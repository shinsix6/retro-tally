import type {
  AppSetting,
  BillingPeriod,
  Member,
  PaymentRecord,
} from '../types/models.ts'
import { createTranslator } from '../i18n/translations.ts'
import type { Language } from '../i18n/translations.ts'
import { formatPeriodLabel, formatRupiah } from './formatters.ts'

function resolveLanguage(settings: AppSetting): Language {
  return settings.language === 'en' ? 'en' : 'id'
}

/**
 * Builds a personalized `wa.me` reminder link for a member with an outstanding
 * bill. Returns `null` when the member has no WhatsApp number on file.
 */
export function buildMemberReminderLink(
  record: PaymentRecord,
  period: BillingPeriod,
  member: Member,
  settings: AppSetting,
): string | null {
  if (!member.phone) {
    return null
  }

  const language = resolveLanguage(settings)
  const t = createTranslator(language)
  const periodLabel = formatPeriodLabel(period.period_key, language)

  const settled = record.credit_applied + record.amount_paid
  const remaining = Math.max(record.base_amount - settled, 0)

  const lines = [
    t('wa.reminder.greeting', { name: member.name }),
    t('wa.reminder.intro', {
      kos: settings.kos_name,
      period: periodLabel,
    }),
    t('wa.reminder.bill', { amount: formatRupiah(record.base_amount) }),
  ]

  if (record.credit_applied > 0) {
    lines.push(
      t('wa.reminder.credit', {
        amount: formatRupiah(record.credit_applied),
      }),
    )
  }
  if (record.amount_paid > 0) {
    lines.push(
      t('wa.reminder.paid', { amount: formatRupiah(record.amount_paid) }),
    )
  }

  lines.push(t('wa.reminder.remaining', { amount: formatRupiah(remaining) }))

  if (settings.payment_account) {
    lines.push(
      t('wa.reminder.payTo', { account: settings.payment_account }),
    )
  }
  lines.push(t('wa.reminder.thanks'))

  return `https://wa.me/${member.phone}?text=${encodeURIComponent(lines.join('\n'))}`
}

function remainingFor(record: PaymentRecord): number {
  return Math.max(
    record.base_amount - record.credit_applied - record.amount_paid,
    0,
  )
}

function settledFor(record: PaymentRecord): number {
  return Math.min(
    record.base_amount,
    record.credit_applied + record.amount_paid,
  )
}

/**
 * Builds a plain-text group recap for the kos WhatsApp group. The text uses
 * WhatsApp's `*bold*` markers and is safe to copy verbatim from the clipboard.
 * `members` is optional so the recap still renders without a member directory.
 */
export function buildGroupRecapText(
  period: BillingPeriod,
  records: PaymentRecord[],
  settings: AppSetting,
  members: Member[] = [],
): string {
  const language = resolveLanguage(settings)
  const t = createTranslator(language)
  const periodLabel = formatPeriodLabel(period.period_key, language)

  const memberById = new Map<number, Member>()
  for (const member of members) {
    if (member.id != null) {
      memberById.set(member.id, member)
    }
  }

  const nameFor = (record: PaymentRecord): string =>
    memberById.get(record.member_id)?.name ??
    t('format.residentFallback', { id: record.member_id })

  const roomFor = (record: PaymentRecord): string => {
    const room = memberById.get(record.member_id)?.room_number
    return room ? ` (${room})` : ''
  }

  const billable = records.filter((record) => record.status !== 'exempt')
  const collected = billable.reduce(
    (total, record) => total + settledFor(record),
    0,
  )
  const outstanding = billable.reduce(
    (total, record) => total + remainingFor(record),
    0,
  )

  const paid = records.filter((record) => record.status === 'paid')
  const unpaid = records.filter(
    (record) => record.status === 'unpaid' || record.status === 'partial',
  )
  const exempt = records.filter((record) => record.status === 'exempt')

  const lines = [
    t('wa.recap.title', { kos: settings.kos_name, period: periodLabel }),
    '',
    t('wa.recap.totalBill', {
      amount: formatRupiah(period.total_bill),
    }),
    t('wa.recap.perMember', {
      amount: formatRupiah(period.base_amount),
    }),
    t('wa.recap.collected', { amount: formatRupiah(collected) }),
    t('wa.recap.outstanding', { amount: formatRupiah(outstanding) }),
    t('wa.recap.surplus', {
      amount: formatRupiah(period.rounding_surplus),
    }),
    '',
    t('wa.recap.paidHeader', { count: paid.length }),
  ]

  if (paid.length === 0) {
    lines.push(t('wa.recap.nonePaid'))
  } else {
    for (const record of paid) {
      lines.push(
        `- ${nameFor(record)}${roomFor(record)}: ${formatRupiah(settledFor(record))}`,
      )
    }
  }

  lines.push('', t('wa.recap.unpaidHeader', { count: unpaid.length }))

  if (unpaid.length === 0) {
    lines.push(t('wa.recap.noneUnpaid'))
  } else {
    for (const record of unpaid) {
      const deposit =
        record.credit_applied > 0
          ? t('wa.recap.creditSuffix', {
              amount: formatRupiah(record.credit_applied),
            })
          : ''
      lines.push(
        t('wa.recap.unpaidLine', {
          name: nameFor(record),
          room: roomFor(record),
          amount: formatRupiah(remainingFor(record)),
          deposit,
        }),
      )
    }
  }

  if (exempt.length > 0) {
    lines.push('', t('wa.recap.exemptHeader', { count: exempt.length }))
    for (const record of exempt) {
      lines.push(`- ${nameFor(record)}${roomFor(record)}`)
    }
  }

  if (settings.payment_account) {
    lines.push(
      '',
      t('wa.recap.payTo', { account: settings.payment_account }),
    )
  }

  lines.push('', t('wa.recap.footer'))

  return lines.join('\n')
}
