import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Download, Upload } from 'lucide-react'
import { RetroBadge } from '../components/ui/RetroBadge.tsx'
import { RetroButton } from '../components/ui/RetroButton.tsx'
import { RetroCard } from '../components/ui/RetroCard.tsx'
import { RetroInput } from '../components/ui/RetroInput.tsx'
import { RetroSelect } from '../components/ui/RetroSelect.tsx'
import { useBillingPeriods } from '../hooks/useBillingPeriods.ts'
import { useLanguage } from '../hooks/useLanguage.ts'
import { useMembers } from '../hooks/useMembers.ts'
import { useAllPaymentRecords } from '../hooks/usePaymentRecords.ts'
import { useSettings } from '../hooks/useSettings.ts'
import type { Language } from '../i18n/translations.ts'
import {
  exportFullBackupJson,
  exportPeriodToCsv,
  importFullBackupJson,
} from '../services/exportService.ts'
import {
  formatDateTime,
  formatPeriodLabel,
} from '../services/formatters.ts'
import { updateSettings } from '../services/settingsService.ts'
import type { AppSetting, RoundingStep } from '../types/models.ts'

const ROUNDING_OPTIONS: ReadonlyArray<{ value: RoundingStep; label: string }> =
  [
    { value: 100, label: 'Rp100' },
    { value: 500, label: 'Rp500' },
    { value: 1000, label: 'Rp1.000' },
  ]

function LanguageSelector() {
  const { t, language, setLanguage } = useLanguage()
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleChange(next: Language) {
    setIsSaving(true)
    setError(null)
    try {
      await setLanguage(next)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : t('settings.errorSave'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <RetroCard className="p-4">
      <RetroSelect
        label={t('settings.language')}
        value={language}
        onChange={(event) => {
          void handleChange(event.target.value as Language)
        }}
        hint={t('settings.languageHint')}
        disabled={isSaving}
      >
        <option value="id">Bahasa Indonesia</option>
        <option value="en">English</option>
      </RetroSelect>
      {error ? (
        <p role="alert" className="mt-2 text-xs font-bold">
          {error}
        </p>
      ) : null}
    </RetroCard>
  )
}

function SettingsForm({ initial }: { initial: AppSetting }) {
  const { t } = useLanguage()
  const [kosName, setKosName] = useState(initial.kos_name)
  const [defaultBill, setDefaultBill] = useState(String(initial.default_bill))
  const [roundingStep, setRoundingStep] = useState<RoundingStep>(
    initial.rounding_step,
  )
  const [paymentAccount, setPaymentAccount] = useState(
    initial.payment_account,
  )
  const [isSaving, setIsSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    const parsedBill = Number.parseInt(defaultBill, 10)

    setIsSaving(true)
    setError(null)
    setSaved(false)
    try {
      await updateSettings({
        kos_name: kosName,
        default_bill:
          Number.isFinite(parsedBill) && parsedBill >= 0 ? parsedBill : 0,
        rounding_step: roundingStep,
        payment_account: paymentAccount,
      })
      setSaved(true)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : t('settings.errorSave'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <RetroCard className="p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wide">
            {t('settings.kosTitle')}
          </p>
          <p className="mt-1 text-xs font-medium">
            {t('settings.kosDescription')}
          </p>
        </div>
        {saved ? (
          <RetroBadge variant="lunas">{t('settings.saved')}</RetroBadge>
        ) : null}
      </div>

      <div className="mt-4 space-y-4">
        <RetroInput
          label={t('settings.kosName')}
          value={kosName}
          onChange={(event) => {
            setKosName(event.target.value)
            setSaved(false)
          }}
          placeholder={t('settings.kosNamePlaceholder')}
        />

        <RetroInput
          label={t('settings.defaultBill')}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={defaultBill}
          onChange={(event) => {
            setDefaultBill(event.target.value)
            setSaved(false)
          }}
          hint={t('settings.defaultBillHint')}
        />

        <RetroSelect
          label={t('settings.rounding')}
          value={String(roundingStep)}
          onChange={(event) => {
            setRoundingStep(Number(event.target.value) as RoundingStep)
            setSaved(false)
          }}
        >
          {ROUNDING_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </RetroSelect>

        <RetroInput
          label={t('settings.paymentInfo')}
          value={paymentAccount}
          onChange={(event) => {
            setPaymentAccount(event.target.value)
            setSaved(false)
          }}
          placeholder={t('settings.paymentInfoPlaceholder')}
          hint={t('settings.paymentInfoHint')}
        />

        <RetroButton
          variant="primary"
          fullWidth
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? t('common.saving') : t('settings.save')}
        </RetroButton>

        {error ? (
          <p role="alert" className="text-xs font-bold">
            {error}
          </p>
        ) : null}
      </div>
    </RetroCard>
  )
}

interface Feedback {
  kind: 'success' | 'error'
  text: string
}

function DataPortability({ settings }: { settings: AppSetting }) {
  const { t, language } = useLanguage()
  const periods = useBillingPeriods() ?? []
  const members = useMembers() ?? []
  const allRecords = useAllPaymentRecords() ?? []

  const [selectedPeriodKey, setSelectedPeriodKey] = useState('')
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [busy, setBusy] = useState<'backup' | 'restore' | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const selectedPeriod =
    periods.find((period) => period.period_key === selectedPeriodKey) ??
    periods[0] ??
    null
  const periodRecords =
    selectedPeriod?.id == null
      ? []
      : allRecords.filter(
          (record) => record.period_id === selectedPeriod.id,
        )

  function handleCsvExport() {
    if (!selectedPeriod) {
      return
    }

    setFeedback(null)
    try {
      exportPeriodToCsv(
        selectedPeriod,
        periodRecords,
        members,
        language,
      )
      setFeedback({
        kind: 'success',
        text: t('settings.csvSuccess', {
          period: formatPeriodLabel(selectedPeriod.period_key, language),
        }),
      })
    } catch (cause) {
      setFeedback({
        kind: 'error',
        text:
          cause instanceof Error ? cause.message : t('settings.csvError'),
      })
    }
  }

  async function handleBackup() {
    setBusy('backup')
    setFeedback(null)
    try {
      await exportFullBackupJson()
      setFeedback({
        kind: 'success',
        text: t('settings.backupSuccess'),
      })
    } catch (cause) {
      setFeedback({
        kind: 'error',
        text:
          cause instanceof Error ? cause.message : t('settings.backupError'),
      })
    } finally {
      setBusy(null)
    }
  }

  async function handleRestoreFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) {
      return
    }

    if (!window.confirm(t('settings.restoreConfirm'))) {
      return
    }

    setBusy('restore')
    setFeedback(null)
    try {
      const payload = await importFullBackupJson(file)
      setFeedback({
        kind: 'success',
        text: t('settings.restoreSuccess', {
          members: payload.members.length,
          periods: payload.billing_periods.length,
        }),
      })
    } catch (cause) {
      setFeedback({
        kind: 'error',
        text:
          cause instanceof Error
            ? cause.message
            : t('settings.restoreError'),
      })
    } finally {
      setBusy(null)
    }
  }

  return (
    <RetroCard className="p-4">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-wide">
          {t('settings.dataTitle')}
        </p>
        <p className="mt-1 text-xs font-medium">
          {t('settings.dataDescription')}
        </p>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <RetroSelect
            label={t('settings.csvPeriod')}
            value={selectedPeriod?.period_key ?? ''}
            onChange={(event) => {
              setSelectedPeriodKey(event.target.value)
              setFeedback(null)
            }}
            disabled={periods.length === 0}
          >
            {periods.length === 0 ? (
              <option value="">{t('settings.csvNoPeriod')}</option>
            ) : (
              periods.map((period) => (
                <option key={period.id} value={period.period_key}>
                  {formatPeriodLabel(period.period_key, language)}
                </option>
              ))
            )}
          </RetroSelect>
          <p className="mt-1 text-xs font-medium">
            {selectedPeriod
              ? t('settings.csvCount', {
                  count: periodRecords.length,
                  period: formatPeriodLabel(
                    selectedPeriod.period_key,
                    language,
                  ),
                })
              : t('settings.csvNeedPeriod')}
          </p>
          <RetroButton
            variant="secondary"
            fullWidth
            className="mt-3"
            onClick={handleCsvExport}
            disabled={!selectedPeriod || periodRecords.length === 0}
          >
            <Download size={16} strokeWidth={2} aria-hidden="true" />
            {t('settings.exportCsv')}
          </RetroButton>
        </div>

        <div className="border-t-2 border-retro-black pt-4">
          <p className="text-xs font-extrabold uppercase tracking-wide">
            {t('settings.backupSection')}
          </p>
          <p className="mt-1 text-xs font-medium">
            {t('settings.lastBackup', {
              date: formatDateTime(settings.last_backup_at, language),
            })}
          </p>
          <RetroButton
            variant="primary"
            fullWidth
            className="mt-3"
            onClick={handleBackup}
            disabled={busy != null}
          >
            <Download size={16} strokeWidth={2} aria-hidden="true" />
            {busy === 'backup'
              ? t('settings.preparing')
              : t('settings.backup')}
          </RetroButton>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleRestoreFile}
          />
          <RetroButton
            variant="neutral"
            fullWidth
            className="mt-2"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy != null}
          >
            <Upload size={16} strokeWidth={2} aria-hidden="true" />
            {busy === 'restore'
              ? t('settings.restoring')
              : t('settings.restore')}
          </RetroButton>
          <p className="mt-2 text-xs font-medium">
            {t('settings.restoreHint')}
          </p>
        </div>

        {feedback ? (
          <p
            role={feedback.kind === 'error' ? 'alert' : 'status'}
            className={`border-2 border-retro-black p-2 text-xs font-bold ${
              feedback.kind === 'success'
                ? 'bg-retro-green text-retro-black'
                : 'bg-retro-white text-retro-black'
            }`}
          >
            {feedback.text}
          </p>
        ) : null}
      </div>
    </RetroCard>
  )
}

export function SettingsPage() {
  const { t } = useLanguage()
  const settings = useSettings()

  if (!settings) {
    return (
      <RetroCard className="p-4">
        <p className="text-sm font-medium">{t('settings.loading')}</p>
      </RetroCard>
    )
  }

  return (
    <div className="space-y-4">
      <LanguageSelector />
      <SettingsForm initial={settings} />
      <DataPortability settings={settings} />
    </div>
  )
}
