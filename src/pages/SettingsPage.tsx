import { useState } from 'react'
import { RetroBadge } from '../components/ui/RetroBadge.tsx'
import { RetroButton } from '../components/ui/RetroButton.tsx'
import { RetroCard } from '../components/ui/RetroCard.tsx'
import { RetroInput } from '../components/ui/RetroInput.tsx'
import { RetroSelect } from '../components/ui/RetroSelect.tsx'
import { useSettings } from '../hooks/useSettings.ts'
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

export function SettingsPage() {
  const settings = useSettings()

  if (!settings) {
    return (
      <RetroCard className="p-4">
        <p className="text-sm font-medium">Memuat pengaturan...</p>
      </RetroCard>
    )
  }

  return <SettingsForm initial={settings} />
}
