import { useState } from 'react'
import { RetroBottomSheet } from '../ui/RetroBottomSheet.tsx'
import { RetroButton } from '../ui/RetroButton.tsx'
import { RetroInput } from '../ui/RetroInput.tsx'
import { useLanguage } from '../../hooks/useLanguage.ts'
import { formatRupiah } from '../../services/formatters.ts'
import { updateBillingPeriod } from '../../services/billingService.ts'
import type { BillingPeriod } from '../../types/models.ts'

export interface PeriodEditSheetProps {
  open: boolean
  onClose: () => void
  period: BillingPeriod
  onUpdated?: (period: BillingPeriod) => void
}

export function PeriodEditSheet({
  open,
  onClose,
  period,
  onUpdated,
}: PeriodEditSheetProps) {
  const { t } = useLanguage()
  const [periodKey, setPeriodKey] = useState(period.period_key)
  const [totalBill, setTotalBill] = useState(String(period.total_bill))
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const parsedBill = Number.parseInt(totalBill, 10)
  const totalBillValue =
    Number.isFinite(parsedBill) && parsedBill >= 0 ? parsedBill : 0

  async function handleSave() {
    if (period.id == null || isSaving) {
      return
    }

    setIsSaving(true)
    setError(null)
    try {
      const updated = await updateBillingPeriod(period.id, {
        label: periodKey,
        total_bill: totalBillValue,
      })
      onUpdated?.(updated)
      onClose()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : t('period.errorUpdate'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  const footer = (
    <RetroButton
      variant="primary"
      fullWidth
      onClick={handleSave}
      disabled={isSaving}
    >
      {isSaving ? t('common.saving') : t('period.save')}
    </RetroButton>
  )

  return (
    <RetroBottomSheet
      open={open}
      onClose={onClose}
      title={t('period.editTitle')}
      description={t('period.editDescription')}
      footer={footer}
    >
      <div className="space-y-4">
        <RetroInput
          label={t('period.period')}
          type="month"
          value={periodKey}
          onChange={(event) => setPeriodKey(event.target.value)}
        />

        <RetroInput
          label={t('period.totalIsp')}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={totalBill}
          onChange={(event) => setTotalBill(event.target.value)}
          hint={t('period.preview', {
            amount: formatRupiah(totalBillValue),
          })}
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
