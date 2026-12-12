import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Download, Upload } from 'lucide-react'
import { RetroBadge } from '../components/ui/RetroBadge.tsx'
import { RetroButton } from '../components/ui/RetroButton.tsx'
import { RetroCard } from '../components/ui/RetroCard.tsx'
import { RetroInput } from '../components/ui/RetroInput.tsx'
import { RetroSelect } from '../components/ui/RetroSelect.tsx'
import { useBillingPeriods } from '../hooks/useBillingPeriods.ts'
import { useMembers } from '../hooks/useMembers.ts'
import { useAllPaymentRecords } from '../hooks/usePaymentRecords.ts'
import { useSettings } from '../hooks/useSettings.ts'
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

function SettingsForm({ initial }: { initial: AppSetting }) {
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
        cause instanceof Error ? cause.message : 'Gagal menyimpan pengaturan.',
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
            Pengaturan Kos
          </p>
          <p className="mt-1 text-xs font-medium">
            Nilai default dipakai saat membuat tagihan bulan baru.
          </p>
        </div>
        {saved ? <RetroBadge variant="lunas">Tersimpan</RetroBadge> : null}
      </div>

      <div className="mt-4 space-y-4">
        <RetroInput
          label="Nama kos"
          value={kosName}
          onChange={(event) => {
            setKosName(event.target.value)
            setSaved(false)
          }}
          placeholder="Contoh: Kos Wi-Fi"
        />

        <RetroInput
          label="Nominal tagihan default"
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={defaultBill}
          onChange={(event) => {
            setDefaultBill(event.target.value)
            setSaved(false)
          }}
          hint="Total tagihan ISP bulanan dalam Rupiah."
        />

        <RetroSelect
          label="Pembulatan per penghuni"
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
          label="Info pembayaran"
          value={paymentAccount}
          onChange={(event) => {
            setPaymentAccount(event.target.value)
            setSaved(false)
          }}
          placeholder="BCA 123456789 a.n. Budi"
          hint="Ditampilkan pada pengingat WhatsApp penghuni."
        />

        <RetroButton
          variant="primary"
          fullWidth
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? 'Menyimpan...' : 'Simpan Pengaturan'}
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
      exportPeriodToCsv(selectedPeriod, periodRecords, members)
      setFeedback({
        kind: 'success',
        text: `Laporan CSV ${formatPeriodLabel(selectedPeriod.period_key)} berhasil diunduh.`,
      })
    } catch (cause) {
      setFeedback({
        kind: 'error',
        text:
          cause instanceof Error
            ? cause.message
            : 'Gagal membuat laporan CSV.',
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
        text: 'Backup JSON berhasil diunduh.',
      })
    } catch (cause) {
      setFeedback({
        kind: 'error',
        text:
          cause instanceof Error ? cause.message : 'Gagal membuat backup.',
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

    const confirmed = window.confirm(
      'Pulihkan backup ini? Seluruh data yang ada sekarang akan diganti dan tidak bisa dibatalkan.',
    )
    if (!confirmed) {
      return
    }

    setBusy('restore')
    setFeedback(null)
    try {
      const payload = await importFullBackupJson(file)
      setFeedback({
        kind: 'success',
        text: `Backup dipulihkan: ${payload.members.length} penghuni dan ${payload.billing_periods.length} periode.`,
      })
    } catch (cause) {
      setFeedback({
        kind: 'error',
        text:
          cause instanceof Error ? cause.message : 'Gagal memulihkan backup.',
      })
    } finally {
      setBusy(null)
    }
  }

  return (
    <RetroCard className="p-4">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-wide">
          Laporan & Backup
        </p>
        <p className="mt-1 text-xs font-medium">
          Data tersimpan lokal. Unduh laporan bulanan atau salinan penuh
          sebelum berganti perangkat.
        </p>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <RetroSelect
            label="Periode laporan CSV"
            value={selectedPeriod?.period_key ?? ''}
            onChange={(event) => {
              setSelectedPeriodKey(event.target.value)
              setFeedback(null)
            }}
            disabled={periods.length === 0}
          >
            {periods.length === 0 ? (
              <option value="">Belum ada periode</option>
            ) : (
              periods.map((period) => (
                <option key={period.id} value={period.period_key}>
                  {formatPeriodLabel(period.period_key)}
                </option>
              ))
            )}
          </RetroSelect>
          <p className="mt-1 text-xs font-medium">
            {selectedPeriod
              ? `${periodRecords.length} catatan pembayaran pada ${formatPeriodLabel(selectedPeriod.period_key)}.`
              : 'Buat periode tagihan terlebih dahulu.'}
          </p>
          <RetroButton
            variant="secondary"
            fullWidth
            className="mt-3"
            onClick={handleCsvExport}
            disabled={!selectedPeriod || periodRecords.length === 0}
          >
            <Download size={16} strokeWidth={2} aria-hidden="true" />
            Ekspor CSV Bulanan
          </RetroButton>
        </div>

        <div className="border-t-2 border-retro-black pt-4">
          <p className="text-xs font-extrabold uppercase tracking-wide">
            Backup penuh
          </p>
          <p className="mt-1 text-xs font-medium">
            Terakhir backup: {formatDateTime(settings.last_backup_at)}
          </p>
          <RetroButton
            variant="primary"
            fullWidth
            className="mt-3"
            onClick={handleBackup}
            disabled={busy != null}
          >
            <Download size={16} strokeWidth={2} aria-hidden="true" />
            {busy === 'backup' ? 'Menyiapkan...' : 'Backup JSON'}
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
            {busy === 'restore' ? 'Memulihkan...' : 'Pulihkan dari JSON'}
          </RetroButton>
          <p className="mt-2 text-xs font-medium">
            Pemulihan akan mengganti seluruh data lokal setelah validasi file.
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
  const settings = useSettings()

  if (!settings) {
    return (
      <RetroCard className="p-4">
        <p className="text-sm font-medium">Memuat pengaturan...</p>
      </RetroCard>
    )
  }

  return (
    <div className="space-y-4">
      <SettingsForm initial={settings} />
      <DataPortability settings={settings} />
    </div>
  )
}
