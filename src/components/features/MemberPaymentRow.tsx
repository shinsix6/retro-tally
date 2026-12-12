import { useState } from 'react'
import { MessageCircle, Wallet } from 'lucide-react'
import { RetroBadge } from '../ui/RetroBadge.tsx'
import type { RetroBadgeVariant } from '../ui/RetroBadge.tsx'
import { RetroButton } from '../ui/RetroButton.tsx'
import { RetroCard } from '../ui/RetroCard.tsx'
import { useLanguage } from '../../hooks/useLanguage.ts'
import type { TranslationKey } from '../../i18n/translations.ts'
import { formatRupiah } from '../../services/formatters.ts'
import { markAsExactPaid } from '../../services/paymentService.ts'
import { buildMemberReminderLink } from '../../services/whatsappService.ts'
import type {
  AppSetting,
  BillingPeriod,
  Member,
  PaymentRecord,
} from '../../types/models.ts'

export interface MemberPaymentRowProps {
  record: PaymentRecord
  member: Member | undefined
  period: BillingPeriod
  settings: AppSetting | undefined
  onOpen: (record: PaymentRecord, member: Member) => void
}

interface BadgeState {
  variant: RetroBadgeVariant
  labelKey: TranslationKey
}

function resolveBadge(record: PaymentRecord): BadgeState {
  if (record.status === 'paid') {
    return { variant: 'lunas', labelKey: 'badge.paid' }
  }
  if (record.status === 'exempt') {
    return { variant: 'dibebaskan', labelKey: 'badge.exempt' }
  }
  if (record.credit_applied > 0) {
    return { variant: 'potong-deposit', labelKey: 'badge.creditApplied' }
  }
  if (record.status === 'partial') {
    return { variant: 'belum-bayar', labelKey: 'badge.partial' }
  }
  return { variant: 'belum-bayar', labelKey: 'badge.unpaid' }
}

export function MemberPaymentRow({
  record,
  member,
  period,
  settings,
  onOpen,
}: MemberPaymentRowProps) {
  const { t } = useLanguage()
  const [isPaying, setIsPaying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const badge = resolveBadge(record)
  const remaining = Math.max(
    record.base_amount - record.credit_applied - record.amount_paid,
    0,
  )
  const canPay = record.status !== 'paid' && record.status !== 'exempt'
  const reminderLink =
    member && settings
      ? buildMemberReminderLink(record, period, member, settings)
      : null

  async function handleExactPay() {
    if (record.id == null || isPaying) {
      return
    }

    setIsPaying(true)
    setError(null)
    try {
      await markAsExactPaid(record.id, 'cash')
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : t('payment.errorMark'),
      )
    } finally {
      setIsPaying(false)
    }
  }

  function handleReminder() {
    if (!reminderLink) {
      return
    }
    window.open(reminderLink, '_blank', 'noopener,noreferrer')
  }

  return (
    <RetroCard className="p-3">
      <button
        type="button"
        onClick={() => member && onOpen(record, member)}
        disabled={!member}
        className="w-full text-left disabled:cursor-default"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">
              {member?.name ?? t('members.notFound')}
            </p>
            <p className="truncate text-xs font-medium">
              {member?.room_number || t('members.noRoom')}
            </p>
          </div>
          <RetroBadge variant={badge.variant}>{t(badge.labelKey)}</RetroBadge>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
          <span>{t('payment.bill')}</span>
          <span className="numeric text-right font-bold">
            {formatRupiah(record.base_amount)}
          </span>
          {record.credit_applied > 0 ? (
            <>
              <span>{t('payment.creditApplied')}</span>
              <span className="numeric text-right font-bold">
                -{formatRupiah(record.credit_applied)}
              </span>
            </>
          ) : null}
          {record.amount_paid > 0 ? (
            <>
              <span>{t('payment.paid')}</span>
              <span className="numeric text-right font-bold">
                {formatRupiah(record.amount_paid)}
              </span>
            </>
          ) : null}
          {record.carried_forward > 0 ? (
            <>
              <span>{t('payment.nextDeposit')}</span>
              <span className="numeric text-right font-bold">
                +{formatRupiah(record.carried_forward)}
              </span>
            </>
          ) : null}
          {record.change_returned > 0 ? (
            <>
              <span>{t('payment.change')}</span>
              <span className="numeric text-right font-bold">
                {formatRupiah(record.change_returned)}
              </span>
            </>
          ) : null}
          <span className="font-bold">{t('payment.remaining')}</span>
          <span className="numeric text-right font-bold">
            {formatRupiah(remaining)}
          </span>
        </div>
      </button>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <RetroButton
          variant="primary"
          size="sm"
          onClick={handleExactPay}
          disabled={!canPay || isPaying || record.id == null}
        >
          <Wallet size={14} strokeWidth={2} aria-hidden="true" />
          {isPaying
            ? t('common.saving')
            : record.status === 'paid'
              ? t('badge.paid')
              : record.status === 'exempt'
                ? t('badge.exempt')
                : t('payment.payExact')}
        </RetroButton>
        <RetroButton
          variant="secondary"
          size="sm"
          onClick={handleReminder}
          disabled={!reminderLink}
          title={
            reminderLink
              ? t('wa.reminder.send')
              : t('wa.reminder.noPhone')
          }
        >
          <MessageCircle size={14} strokeWidth={2} aria-hidden="true" />
          WA
        </RetroButton>
      </div>

      {error ? (
        <p role="alert" className="mt-2 text-xs font-bold">
          {error}
        </p>
      ) : null}
    </RetroCard>
  )
}
