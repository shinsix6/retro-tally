import { useState } from 'react'
import { RetroBottomSheet } from '../ui/RetroBottomSheet.tsx'
import { RetroButton } from '../ui/RetroButton.tsx'
import { RetroInput } from '../ui/RetroInput.tsx'
import { RetroBadge } from '../ui/RetroBadge.tsx'
import { formatRupiah } from '../../services/formatters.ts'
import {
  recordCustomPayment,
  resetPaymentRecord,
} from '../../services/paymentService.ts'
import type { OverpaymentAction } from '../../services/paymentService.ts'
import type {
  Member,
  PaymentMethod,
  PaymentRecord,
} from '../../types/models.ts'

export interface PaymentBottomSheetProps {
  open: boolean
  onClose: () => void
  record: PaymentRecord | null
  member: Member | null
}

const PAYMENT_METHODS: ReadonlyArray<{
  value: PaymentMethod
  label: string
}> = [
  { value: 'transfer', label: 'Transfer' },
  { value: 'cash', label: 'Cash' },
  { value: 'qris', label: 'QRIS' },
]

function ceilToStep(value: number, step: number): number {
  if (value <= 0) {
    return 0
  }
  return Math.ceil(value / step) * step
}

export function PaymentBottomSheet({
  open,
  onClose,
  record,
  member,
}: PaymentBottomSheetProps) {
  const [amount, setAmount] = useState(() => {
    if (!record) {
      return ''
    }
    const due = Math.max(record.base_amount - record.credit_applied, 0)
    return String(record.amount_paid > 0 ? record.amount_paid : due)
  })
  const [method, setMethod] = useState<PaymentMethod>(record?.method ?? 'cash')
  const [overpaymentAction, setOverpaymentAction] =
    useState<OverpaymentAction>(
      record && record.change_returned > 0 ? 'returned' : 'carried_forward',
    )
  const [notes, setNotes] = useState(record?.notes ?? '')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open || !record || !member) {
    return null
  }

  const due = Math.max(record.base_amount - record.credit_applied, 0)
  const parsedAmount = Number.parseInt(amount, 10)
  const amountPaid = Number.isFinite(parsedAmount) && parsedAmount > 0
    ? parsedAmount
    : 0
  const difference = amountPaid - due
  const isOverpaying = difference > 0
  const isUnderpaying = difference < 0

  const chipValues = [
    { label: 'Pas', value: due },
    { label: 'Bulat 5rb', value: ceilToStep(due, 5000) },
    { label: 'Rp50.000', value: 50000 },
    { label: 'Rp100.000', value: 100000 },
  ].filter(
    (chip, index, list) =>
      list.findIndex((item) => item.value === chip.value) === index,
  )

  async function handleSave() {
    if (record == null || record.id == null) {
      return
    }

    setIsSaving(true)
    setError(null)
    try {
      await recordCustomPayment({
        recordId: record.id,
        amount_paid: amountPaid,
        overpayment_action: isOverpaying ? overpaymentAction : undefined,
        method,
        notes,
      })
      onClose()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Gagal menyimpan pembayaran.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleReset() {
    if (record == null || record.id == null) {
      return
    }
    if (!window.confirm('Reset status pembayaran penghuni ini?')) {
      return
    }

    setIsSaving(true)
    setError(null)
    try {
      await resetPaymentRecord(record.id)
      onClose()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Gagal mereset pembayaran.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const footer = (
    <div className="flex flex-col gap-2">
      <RetroButton
        variant="primary"
        fullWidth
        onClick={handleSave}
        disabled={isSaving}
      >
        {isSaving ? 'Menyimpan...' : 'Simpan Pembayaran'}
      </RetroButton>
      <RetroButton
        variant="danger"
        fullWidth
        onClick={handleReset}
        disabled={isSaving}
      >
        Reset Status
      </RetroButton>
    </div>
  )

  return (
    <RetroBottomSheet
      open={open}
      onClose={onClose}
      title="Pembayaran"
      description={`${member.name}${member.room_number ? ` • ${member.room_number}` : ''}`}
      footer={footer}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
          <span>Tagihan</span>
          <span className="numeric text-right font-bold">
            {formatRupiah(record.base_amount)}
          </span>
          <span>Potong deposit</span>
          <span className="numeric text-right font-bold">
            -{formatRupiah(record.credit_applied)}
          </span>
          <span className="font-bold">Perlu dibayar</span>
          <span className="numeric text-right font-bold">
            {formatRupiah(due)}
          </span>
        </div>

        <div>
          <p className="mb-2 text-xs font-extrabold uppercase tracking-wide">
            Nominal cepat
          </p>
          <div className="grid grid-cols-2 gap-2">
            {chipValues.map((chip) => (
              <RetroButton
                key={chip.value}
                variant={amountPaid === chip.value ? 'secondary' : 'neutral'}
                size="sm"
                onClick={() => setAmount(String(chip.value))}
              >
                <span className="mr-1">{chip.label}</span>
                <span className="numeric">{formatRupiah(chip.value)}</span>
              </RetroButton>
            ))}
          </div>
        </div>

        <RetroInput
          label="Nominal pembayaran"
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          hint="Masukkan total uang yang diterima."
        />

        <div className="border-2 border-retro-black p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wide">
              {isOverpaying
                ? 'Kelebihan bayar'
                : isUnderpaying
                  ? 'Kurang bayar'
                  : 'Pembayaran pas'}
            </span>
            {isOverpaying ? (
              <RetroBadge variant="deposit">Lebih</RetroBadge>
            ) : isUnderpaying ? (
              <RetroBadge variant="belum-bayar">Kurang</RetroBadge>
            ) : (
              <RetroBadge variant="lunas">Pas</RetroBadge>
            )}
          </div>
          <p className="numeric mt-1 text-lg font-bold">
            {formatRupiah(Math.abs(difference))}
          </p>

          {isOverpaying ? (
            <div className="mt-3 space-y-2" role="radiogroup" aria-label="Tindakan kelebihan bayar">
              <RetroButton
                variant={
                  overpaymentAction === 'carried_forward'
                    ? 'secondary'
                    : 'neutral'
                }
                size="sm"
                fullWidth
                role="radio"
                aria-checked={overpaymentAction === 'carried_forward'}
                onClick={() => setOverpaymentAction('carried_forward')}
              >
                Simpan jadi deposit bulan depan
              </RetroButton>
              <RetroButton
                variant={
                  overpaymentAction === 'returned' ? 'secondary' : 'neutral'
                }
                size="sm"
                fullWidth
                role="radio"
                aria-checked={overpaymentAction === 'returned'}
                onClick={() => setOverpaymentAction('returned')}
              >
                Kembalian sudah dikasih
              </RetroButton>
            </div>
          ) : null}
        </div>

        <div>
          <p className="mb-2 text-xs font-extrabold uppercase tracking-wide">
            Metode pembayaran
          </p>
          <div className="grid grid-cols-3 gap-2">
            {PAYMENT_METHODS.map((option) => (
              <RetroButton
                key={option.value}
                variant={method === option.value ? 'secondary' : 'neutral'}
                size="sm"
                onClick={() => setMethod(option.value)}
              >
                {option.label}
              </RetroButton>
            ))}
          </div>
        </div>

        <RetroInput
          label="Catatan (opsional)"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Contoh: dibayar tunai"
        />

        {error ? (
          <p role="alert" className="text-xs font-bold">
            {error}
          </p>
        ) : null}
      </div>
    </RetroBottomSheet>
  )
}
