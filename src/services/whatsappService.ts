import type {
  AppSetting,
  BillingPeriod,
  Member,
  PaymentRecord,
} from '../types/models.ts'
import { formatPeriodLabel, formatRupiah } from './formatters.ts'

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

  const settled = record.credit_applied + record.amount_paid
  const remaining = Math.max(record.base_amount - settled, 0)

  const lines = [
    `Halo ${member.name},`,
    `Pengingat pembayaran Wi-Fi ${settings.kos_name} periode ${formatPeriodLabel(period.period_key)}.`,
    `Tagihan: ${formatRupiah(record.base_amount)}`,
  ]

  if (record.credit_applied > 0) {
    lines.push(`Potong deposit: ${formatRupiah(record.credit_applied)}`)
  }
  if (record.amount_paid > 0) {
    lines.push(`Sudah dibayar: ${formatRupiah(record.amount_paid)}`)
  }

  lines.push(`Sisa tagihan: ${formatRupiah(remaining)}`)

  if (settings.payment_account) {
    lines.push(`Pembayaran ke: ${settings.payment_account}`)
  }
  lines.push('Terima kasih.')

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
  const memberById = new Map<number, Member>()
  for (const member of members) {
    if (member.id != null) {
      memberById.set(member.id, member)
    }
  }

  const nameFor = (record: PaymentRecord): string =>
    memberById.get(record.member_id)?.name ?? `Penghuni #${record.member_id}`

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
    `*Rekap Wi-Fi ${settings.kos_name} — ${formatPeriodLabel(period.period_key)}*`,
    '',
    `Total tagihan ISP: ${formatRupiah(period.total_bill)}`,
    `Tagihan per penghuni: ${formatRupiah(period.base_amount)}`,
    `Terkumpul: ${formatRupiah(collected)}`,
    `Sisa belum bayar: ${formatRupiah(outstanding)}`,
    `Surplus pembulatan: ${formatRupiah(period.rounding_surplus)}`,
    '',
    `*Sudah lunas (${paid.length})*`,
  ]

  if (paid.length === 0) {
    lines.push('- Belum ada')
  } else {
    for (const record of paid) {
      lines.push(
        `- ${nameFor(record)}${roomFor(record)}: ${formatRupiah(settledFor(record))}`,
      )
    }
  }

  lines.push('', `*Belum bayar (${unpaid.length})*`)

  if (unpaid.length === 0) {
    lines.push('- Tidak ada')
  } else {
    for (const record of unpaid) {
      const deposit =
        record.credit_applied > 0
          ? `, potong deposit ${formatRupiah(record.credit_applied)}`
          : ''
      lines.push(
        `- ${nameFor(record)}${roomFor(record)}: sisa ${formatRupiah(remainingFor(record))}${deposit}`,
      )
    }
  }

  if (exempt.length > 0) {
    lines.push('', `*Dibebaskan (${exempt.length})*`)
    for (const record of exempt) {
      lines.push(`- ${nameFor(record)}${roomFor(record)}`)
    }
  }

  if (settings.payment_account) {
    lines.push('', `Pembayaran ke: ${settings.payment_account}`)
  }

  lines.push('', 'Dikirim dari aplikasi Kos Wi-Fi.')

  return lines.join('\n')
}
