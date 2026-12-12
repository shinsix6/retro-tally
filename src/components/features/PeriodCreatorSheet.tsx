import { useState } from 'react'
import { RetroBottomSheet } from '../ui/RetroBottomSheet.tsx'
import { RetroButton } from '../ui/RetroButton.tsx'
import { RetroInput } from '../ui/RetroInput.tsx'
import { RetroSelect } from '../ui/RetroSelect.tsx'
import { useLanguage } from '../../hooks/useLanguage.ts'
import { formatRupiah } from '../../services/formatters.ts'
import { createBillingPeriod } from '../../services/billingService.ts'
import type {
  AppSetting,
  BillingPeriod,
  RoundingStep,
} from '../../types/models.ts'

export interface PeriodCreatorSheetProps {
  open: boolean
  onClose: () => void
  settings: AppSetting | undefined
  defaultPeriodKey: string
  activeMemberCount: number
  onCreated?: (period: BillingPeriod) => void
}

const ROUNDING_OPTIONS: ReadonlyArray<{ value: RoundingStep; label: string }> =
  [
    { value: 100, label: 'Rp100' },
    { value: 500, label: 'Rp500' },
    { value: 1000, label: 'Rp1.000' },
  ]

export function PeriodCreatorSheet({
  open,
  onClose,
  settings,
  defaultPeriodKey,
  activeMemberCount,
  onCreated,
}: PeriodCreatorSheetProps) {
  const { t } = useLanguage()
  const [periodKey, setPeriodKey] = useState(defaultPeriodKey)
  const [totalBill, setTotalBill] = useState(() =>
    String(settings?.default_bill ?? 0),
  )
  const [roundingStep, setRoundingStep] = useState<RoundingStep>(
    settings?.rounding_step ?? 500,
  )
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const parsedBill = Number.parseInt(totalBill, 10)
  const totalBillValue = Number.isFinite(parsedBill) && parsedBill > 0
    ? parsedBill
    : 0

  async function handleCreate() {
    setIsSaving(true)
    setError(null)
    try {
      const period = await createBillingPeriod({
        period_key: periodKey,
        total_bill: totalBillValue,
        rounding_step: roundingStep,
      })
      onCreated?.(period)
      onClose()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : t('period.error'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  const footer = (
    <RetroButton
      variant="primary"
      fullWidth
      onClick={handleCreate}
      disabled={isSaving || activeMemberCount === 0 || totalBillValue <= 0}
    >
      {isSaving ? t('common.saving') : t('period.create')}
    </RetroButton>
  )

  return (
    <RetroBottomSheet
      open={open}
      onClose={onClose}
      title={t('period.createTitle')}
      description={t('period.createDescription')}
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

        <RetroSelect
          label={t('period.rounding')}
          value={String(roundingStep)}
          onChange={(event) =>
            setRoundingStep(Number(event.target.value) as RoundingStep)
          }
        >
          {ROUNDING_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </RetroSelect>

        <p className="text-xs font-medium">
          {t('period.splitInfo', { count: activeMemberCount })}
        </p>

        {activeMemberCount === 0 ? (
          <p className="text-xs font-bold">{t('period.noActive')}</p>
        ) : null}

        {error ? (
          <p role="alert" className="text-xs font-bold">
            {error}
          </p>
        ) : null}
      </div>
    </RetroBottomSheet>
  )
}
