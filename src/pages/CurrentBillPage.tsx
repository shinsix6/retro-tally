import { useState } from 'react'
import { Copy, Download, Plus } from 'lucide-react'
import { RetroBadge } from '../components/ui/RetroBadge.tsx'
import { RetroButton } from '../components/ui/RetroButton.tsx'
import { RetroCard } from '../components/ui/RetroCard.tsx'
import { RetroSelect } from '../components/ui/RetroSelect.tsx'
import { MemberPaymentRow } from '../components/features/MemberPaymentRow.tsx'
import { PaymentBottomSheet } from '../components/features/PaymentBottomSheet.tsx'
import { PeriodCreatorSheet } from '../components/features/PeriodCreatorSheet.tsx'
import { useBillingPeriods } from '../hooks/useBillingPeriods.ts'
import { useMembers } from '../hooks/useMembers.ts'
import { usePaymentRecords } from '../hooks/usePaymentRecords.ts'
import { useSettings } from '../hooks/useSettings.ts'
import { formatPeriodLabel, formatRupiah } from '../services/formatters.ts'
import {
  getCurrentPeriodKey,
  getNextPeriodKey,
} from '../services/periodKey.ts'
import { buildGroupRecapText } from '../services/whatsappService.ts'
import type { BillingPeriod, Member, PaymentRecord } from '../types/models.ts'

type FilterKey = 'all' | 'unpaid' | 'paid'

const FILTERS: ReadonlyArray<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'Semua' },
  { key: 'unpaid', label: 'Belum Bayar' },
  { key: 'paid', label: 'Lunas' },
]

const EMPTY_PERIODS: BillingPeriod[] = []

function isUnpaid(record: PaymentRecord): boolean {
  return record.status === 'unpaid' || record.status === 'partial'
}

function isSettled(record: PaymentRecord): boolean {
  return record.status === 'paid' || record.status === 'exempt'
}

function latestActivityTimestamp(
  period: BillingPeriod,
  records: PaymentRecord[],
): number {
  const closedAt = period.closed_at ? Date.parse(period.closed_at) : NaN
  if (Number.isFinite(closedAt)) {
    return closedAt
  }

  const createdAt = Date.parse(period.created_at)
  let latest = Number.isFinite(createdAt) ? createdAt : 0
  for (const record of records) {
    const updatedAt = Date.parse(record.updated_at)
    if (Number.isFinite(updatedAt) && updatedAt > latest) {
      latest = updatedAt
    }
  }
  return latest
}

export interface CurrentBillPageProps {
  onOpenSettings?: () => void
}

export function CurrentBillPage({ onOpenSettings }: CurrentBillPageProps) {
  const periods = useBillingPeriods()
  const members = useMembers()
  const settings = useSettings()

  const [selectedPeriodId, setSelectedPeriodId] = useState<number | null>(null)
  const [filter, setFilter] = useState<FilterKey>('all')
  const [creatorOpen, setCreatorOpen] = useState(false)
  const [activeRecord, setActiveRecord] = useState<PaymentRecord | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const periodList = periods ?? EMPTY_PERIODS
  const memberList = members ?? []

  const selectedPeriod =
    periodList.find((period) => period.id === selectedPeriodId) ??
    periodList[0] ??
    null
  const records = usePaymentRecords(selectedPeriod?.id ?? null) ?? []

  const memberById = new Map<number, Member>()
  for (const member of memberList) {
    if (member.id != null) {
      memberById.set(member.id, member)
    }
  }

  const activeMemberCount = memberList.filter(
    (member) => member.is_active,
  ).length

  const sortedRecords = [...records].sort((left, right) => {
    const leftName = memberById.get(left.member_id)?.name ?? ''
    const rightName = memberById.get(right.member_id)?.name ?? ''
    return leftName.localeCompare(rightName)
  })

  const visibleRecords = sortedRecords.filter((record) => {
    if (filter === 'unpaid') {
      return isUnpaid(record)
    }
    if (filter === 'paid') {
      return isSettled(record)
    }
    return true
  })

  const unpaidCount = records.filter(isUnpaid).length
  const paidCount = records.filter(isSettled).length

  const billableRecords = records.filter(
    (record) => record.status !== 'exempt',
  )
  const collected = billableRecords.reduce(
    (total, record) =>
      total +
      Math.min(record.base_amount, record.credit_applied + record.amount_paid),
    0,
  )
  const outstanding = billableRecords.reduce(
    (total, record) =>
      total +
      Math.max(
        record.base_amount - record.credit_applied - record.amount_paid,
        0,
      ),
    0,
  )

  const suggestedPeriodKey =
    periodList.length > 0
      ? getNextPeriodKey(periodList[0].period_key)
      : getCurrentPeriodKey()

  const activeMember = activeRecord
    ? (memberById.get(activeRecord.member_id) ?? null)
    : null

  const periodComplete =
    selectedPeriod != null &&
    (selectedPeriod.status === 'closed' ||
      (records.length > 0 && outstanding === 0))

  const parsedLastBackup = settings?.last_backup_at
    ? Date.parse(settings.last_backup_at)
    : NaN
  const lastBackupAt = Number.isFinite(parsedLastBackup)
    ? parsedLastBackup
    : 0
  const showBackupReminder =
    selectedPeriod != null &&
    settings != null &&
    periodComplete &&
    latestActivityTimestamp(selectedPeriod, records) > lastBackupAt

  function showToast(message: string) {
    setToast(message)
    window.setTimeout(() => setToast(null), 2500)
  }

  async function handleCopyRecap() {
    if (!selectedPeriod || !settings) {
      return
    }
    if (!navigator.clipboard) {
      showToast('Clipboard tidak tersedia di perangkat ini.')
      return
    }

    const recap = buildGroupRecapText(
      selectedPeriod,
      records,
      settings,
      memberList,
    )
    try {
      await navigator.clipboard.writeText(recap)
      showToast('Rekap grup berhasil disalin.')
    } catch {
      showToast('Gagal menyalin rekap grup.')
    }
  }

  return (
    <div className="space-y-4">
      <RetroCard className="p-3">
        <RetroSelect
          label="Periode tagihan"
          value={selectedPeriod?.id != null ? String(selectedPeriod.id) : ''}
          onChange={(event) => setSelectedPeriodId(Number(event.target.value))}
          disabled={periodList.length === 0}
        >
          {periodList.length === 0 ? (
            <option value="">Belum ada periode</option>
          ) : (
            periodList.map((period) => (
              <option key={period.id} value={period.id}>
                {formatPeriodLabel(period.period_key)}
              </option>
            ))
          )}
        </RetroSelect>
        <RetroButton
          variant="secondary"
          fullWidth
          className="mt-3"
          onClick={() => setCreatorOpen(true)}
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" />
          Buat Tagihan Bulan Baru
        </RetroButton>
      </RetroCard>

      {selectedPeriod ? (
        <>
          <RetroCard className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-wide">
                  Ringkasan {formatPeriodLabel(selectedPeriod.period_key)}
                </p>
                <p className="mt-1 text-xs font-medium">
                  {selectedPeriod.member_count} penghuni •{' '}
                  {formatRupiah(selectedPeriod.base_amount)}/orang
                </p>
              </div>
              <RetroBadge
                variant={
                  selectedPeriod.status === 'open'
                    ? 'potong-deposit'
                    : 'lunas'
                }
              >
                {selectedPeriod.status === 'open' ? 'BERJALAN' : 'SELESAI'}
              </RetroBadge>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="border-2 border-retro-black p-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wide">
                  Total Tagihan ISP
                </p>
                <p className="numeric mt-0.5 text-base font-bold">
                  {formatRupiah(selectedPeriod.total_bill)}
                </p>
              </div>
              <div className="border-2 border-retro-black p-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wide">
                  Terkumpul
                </p>
                <p className="numeric mt-0.5 text-base font-bold">
                  {formatRupiah(collected)}
                </p>
              </div>
              <div className="border-2 border-retro-black p-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wide">
                  Sisa Belum Bayar
                </p>
                <p className="numeric mt-0.5 text-base font-bold">
                  {formatRupiah(outstanding)}
                </p>
              </div>
              <div className="border-2 border-retro-black p-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wide">
                  Surplus Pembulatan
                </p>
                <p className="numeric mt-0.5 text-base font-bold">
                  {formatRupiah(selectedPeriod.rounding_surplus)}
                </p>
              </div>
            </div>

            <RetroButton
              variant="secondary"
              fullWidth
              className="mt-3"
              onClick={handleCopyRecap}
              disabled={records.length === 0}
            >
              <Copy size={16} strokeWidth={2} aria-hidden="true" />
              Salin Rekap Grup
            </RetroButton>
          </RetroCard>

          {showBackupReminder && selectedPeriod ? (
            <RetroCard className="p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wide">
                  Periode Selesai
                </p>
                <RetroBadge variant="deposit">BACKUP</RetroBadge>
              </div>
              <p className="mt-2 text-sm font-bold">
                Jangan lupa backup data.
              </p>
              <p className="mt-1 text-xs font-medium">
                Periode {formatPeriodLabel(selectedPeriod.period_key)} sudah
                selesai. Simpan salinan JSON agar deposit dan riwayat tetap
                aman.
              </p>
              {onOpenSettings ? (
                <RetroButton
                  variant="secondary"
                  fullWidth
                  className="mt-3"
                  onClick={onOpenSettings}
                >
                  <Download size={16} strokeWidth={2} aria-hidden="true" />
                  Buka Pengaturan Backup
                </RetroButton>
              ) : null}
            </RetroCard>
          ) : null}

          <div className="grid grid-cols-3 gap-2">
            {FILTERS.map((option) => {
              const count =
                option.key === 'all'
                  ? records.length
                  : option.key === 'unpaid'
                    ? unpaidCount
                    : paidCount
              return (
                <RetroButton
                  key={option.key}
                  size="sm"
                  variant={filter === option.key ? 'secondary' : 'neutral'}
                  aria-pressed={filter === option.key}
                  onClick={() => setFilter(option.key)}
                >
                  <span>{option.label}</span>
                  <span className="numeric">{count}</span>
                </RetroButton>
              )
            })}
          </div>

          <div className="space-y-3">
            {visibleRecords.map((record) => (
              <MemberPaymentRow
                key={record.id ?? `${record.period_id}-${record.member_id}`}
                record={record}
                member={memberById.get(record.member_id)}
                period={selectedPeriod}
                settings={settings}
                onOpen={(nextRecord) => setActiveRecord(nextRecord)}
              />
            ))}
            {visibleRecords.length === 0 ? (
              <RetroCard className="p-4 text-sm font-medium">
                Tidak ada penghuni pada filter ini.
              </RetroCard>
            ) : null}
          </div>
        </>
      ) : (
        <RetroCard className="p-4">
          <p className="text-sm font-bold">Belum ada tagihan.</p>
          <p className="mt-1 text-xs font-medium">
            Buat tagihan bulanan pertama setelah menambahkan penghuni aktif.
          </p>
        </RetroCard>
      )}

      {creatorOpen ? (
        <PeriodCreatorSheet
          open
          onClose={() => setCreatorOpen(false)}
          settings={settings}
          defaultPeriodKey={suggestedPeriodKey}
          activeMemberCount={activeMemberCount}
          onCreated={(period) => {
            if (period.id != null) {
              setSelectedPeriodId(period.id)
            }
          }}
        />
      ) : null}

      {activeRecord ? (
        <PaymentBottomSheet
          open
          onClose={() => setActiveRecord(null)}
          record={activeRecord}
          member={activeMember}
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md border-2 border-retro-black bg-retro-green px-4 py-3 text-sm font-bold text-retro-black shadow-retro-card"
        >
          {toast}
        </div>
      ) : null}
    </div>
  )
}
