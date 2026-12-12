import { useState } from 'react'
import { MessageCircle, Wallet } from 'lucide-react'
import { RetroBadge } from '../ui/RetroBadge.tsx'
import type { RetroBadgeVariant } from '../ui/RetroBadge.tsx'
import { RetroButton } from '../ui/RetroButton.tsx'
import { RetroCard } from '../ui/RetroCard.tsx'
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
  label: string
}

function resolveBadge(record: PaymentRecord): BadgeState {
  if (record.status === 'paid') {
    return { variant: 'lunas', label: 'LUNAS' }
  }
  if (record.status === 'exempt') {
    return { variant: 'dibebaskan', label: 'DIBEBASKAN' }
  }
  if (record.credit_applied > 0) {
    return { variant: 'potong-deposit', label: 'POTONG DEPOSIT' }
  }
  if (record.status === 'partial') {
    return { variant: 'belum-bayar', label: 'SEBAGIAN' }
  }
  return { variant: 'belum-bayar', label: 'BELUM BAYAR' }
}

export function MemberPaymentRow({
  record,
  member,
  period,
  settings,
  onOpen,
}: MemberPaymentRowProps) {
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
        cause instanceof Error ? cause.message : 'Gagal menandai pembayaran.',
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
              {member?.name ?? 'Penghuni tidak ditemukan'}
            </p>
            <p className="truncate text-xs font-medium">
              {member?.room_number || 'Tanpa nomor kamar'}
            </p>
          </div>
          <RetroBadge variant={badge.variant}>{badge.label}</RetroBadge>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
          <span>Tagihan</span>
          <span className="numeric text-right font-bold">
            {formatRupiah(record.base_amount)}
          </span>
          {record.credit_applied > 0 ? (
            <>
              <span>Potong deposit</span>
              <span className="numeric text-right font-bold">
                -{formatRupiah(record.credit_applied)}
              </span>
            </>
          ) : null}
          {record.amount_paid > 0 ? (
            <>
              <span>Dibayar</span>
              <span className="numeric text-right font-bold">
                {formatRupiah(record.amount_paid)}
              </span>
            </>
          ) : null}
          {record.carried_forward > 0 ? (
            <>
              <span>Deposit bulan depan</span>
              <span className="numeric text-right font-bold">
                +{formatRupiah(record.carried_forward)}
              </span>
            </>
          ) : null}
          {record.change_returned > 0 ? (
            <>
              <span>Kembalian</span>
              <span className="numeric text-right font-bold">
                {formatRupiah(record.change_returned)}
              </span>
            </>
          ) : null}
          <span className="font-bold">Sisa</span>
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
            ? 'Menyimpan...'
            : record.status === 'paid'
              ? 'Lunas'
              : record.status === 'exempt'
                ? 'Dibebaskan'
                : 'Bayar Pas'}
        </RetroButton>
        <RetroButton
          variant="secondary"
          size="sm"
          onClick={handleReminder}
          disabled={!reminderLink}
          title={
            reminderLink
              ? 'Kirim pengingat WhatsApp'
              : 'Nomor WhatsApp belum diisi'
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
