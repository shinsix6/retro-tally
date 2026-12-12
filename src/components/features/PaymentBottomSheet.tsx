import { useState } from 'react'
import { RetroBottomSheet } from '../ui/RetroBottomSheet.tsx'
import { RetroButton } from '../ui/RetroButton.tsx'
import { RetroInput } from '../ui/RetroInput.tsx'
import { RetroBadge } from '../ui/RetroBadge.tsx'
import { useLanguage } from '../../hooks/useLanguage.ts'
import type { TranslationKey } from '../../i18n/translations.ts'
import { formatRupiah } from '../../services/formatters.ts'
import {
  recordCustomPayment,
  removeRecordFromPeriod,
  resetPaymentRecord,
  updateRecordBaseAmount,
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
  labelKey: TranslationKey
}> = [
  { value: 'transfer', labelKey: 'method.transfer' },
  { value: 'cash', labelKey: 'method.cash' },
  { value: 'qris', labelKey: 'method.qris' },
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
  const { t } = useLanguage()
  const [baseBill, setBaseBill] = useState(() =>
    record ? String(record.base_amount) : '',
  )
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

  const parsedBase = Number.parseInt(baseBill, 10)
  const baseValue =
    Number.isFinite(parsedBase) && parsedBase >= 0
      ? parsedBase
      : record.base_amount
  const previewCredit = Math.min(record.credit_applied, baseValue)
  const due = Math.max(0, baseValue - previewCredit)
  const parsedAmount = Number.parseInt(amount, 10)
  const amountPaid = Number.isFinite(parsedAmount) && parsedAmount > 0
    ? parsedAmount
    : 0
  const difference = amountPaid - due
  const isOverpaying = difference > 0
  const isUnderpaying = difference < 0

  const chipValues = [
    { label: t('chip.exact'), value: due },
    { label: t('chip.round5k'), value: ceilToStep(due, 5000) },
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
      if (baseValue !== record.base_amount) {
        await updateRecordBaseAmount(record.id, baseValue)
      }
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
        cause instanceof Error ? cause.message : t('payment.errorSave'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleReset() {
    if (record == null || record.id == null) {
      return
    }
    if (!window.confirm(t('payment.resetConfirm'))) {
      return
    }

    setIsSaving(true)
    setError(null)
    try {
      await resetPaymentRecord(record.id)
      onClose()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : t('payment.errorReset'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleRemove() {
    if (record == null || record.id == null) {
      return
    }
    if (!window.confirm(t('payment.removeConfirm'))) {
      return
    }

    setIsSaving(true)
    setError(null)
    try {
      await removeRecordFromPeriod(record.id)
      onClose()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : t('payment.errorRemove'),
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
        {isSaving ? t('common.saving') : t('payment.save')}
      </RetroButton>
      <div className="grid grid-cols-2 gap-2">
        <RetroButton
          variant="neutral"
          size="sm"
          onClick={handleReset}
          disabled={isSaving}
        >
          {t('payment.reset')}
        </RetroButton>
        <RetroButton
          variant="danger"
          size="sm"
          onClick={handleRemove}
          disabled={isSaving}
        >
          {t('payment.remove')}
        </RetroButton>
      </div>
    </div>
  )

  return (
    <RetroBottomSheet
      open={open}
      onClose={onClose}
      title={t('payment.title')}
      description={`${member.name}${member.room_number ? ` • ${member.room_number}` : ''}`}
      footer={footer}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
          <span>{t('payment.bill')}</span>
          <span className="numeric text-right font-bold">
            {formatRupiah(record.base_amount)}
          </span>
          <span>{t('payment.creditApplied')}</span>
          <span className="numeric text-right font-bold">
            -{formatRupiah(record.credit_applied)}
          </span>
          <span className="font-bold">{t('payment.due')}</span>
          <span className="numeric text-right font-bold">
            {formatRupiah(due)}
          </span>
        </div>

        <RetroInput
          label={t('payment.baseBill')}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={baseBill}
          onChange={(event) => setBaseBill(event.target.value)}
          hint={t('payment.baseBillHint')}
        />

        <div>
          <p className="mb-2 text-xs font-extrabold uppercase tracking-wide">
            {t('payment.quickAmounts')}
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
          label={t('payment.amount')}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          hint={t('payment.amountHint')}
        />

        <div className="border-2 border-retro-black p-3 shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wide">
              {isOverpaying
                ? t('payment.overpaid')
                : isUnderpaying
                  ? t('payment.underpaid')
                  : t('payment.exact')}
            </span>
            {isOverpaying ? (
              <RetroBadge variant="deposit">{t('badge.over')}</RetroBadge>
            ) : isUnderpaying ? (
              <RetroBadge variant="belum-bayar">
                {t('badge.short')}
              </RetroBadge>
            ) : (
              <RetroBadge variant="lunas">{t('badge.exact')}</RetroBadge>
            )}
          </div>
          <p className="numeric mt-1 text-lg font-bold">
            {formatRupiah(Math.abs(difference))}
          </p>

          {isOverpaying ? (
            <div
              className="mt-3 space-y-2"
              role="radiogroup"
              aria-label={t('payment.overpaymentAria')}
            >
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
                {t('payment.saveAsDeposit')}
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
                {t('payment.changeReturned')}
              </RetroButton>
            </div>
          ) : null}
        </div>

        <div>
          <p className="mb-2 text-xs font-extrabold uppercase tracking-wide">
            {t('payment.method')}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {PAYMENT_METHODS.map((option) => (
              <RetroButton
                key={option.value}
                variant={method === option.value ? 'secondary' : 'neutral'}
                size="sm"
                onClick={() => setMethod(option.value)}
              >
                {t(option.labelKey)}
              </RetroButton>
            ))}
          </div>
        </div>

        <RetroInput
          label={t('payment.notes')}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder={t('payment.notesPlaceholder')}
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
