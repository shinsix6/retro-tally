import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { RetroBadge } from '../components/ui/RetroBadge.tsx'
import { RetroBottomSheet } from '../components/ui/RetroBottomSheet.tsx'
import { RetroCard } from '../components/ui/RetroCard.tsx'
import { MemberPaymentRow } from '../components/features/MemberPaymentRow.tsx'
import { PaymentBottomSheet } from '../components/features/PaymentBottomSheet.tsx'
import { useAllPaymentRecords } from '../hooks/usePaymentRecords.ts'
import { useBillingPeriods } from '../hooks/useBillingPeriods.ts'
import { useMembers } from '../hooks/useMembers.ts'
import { useSettings } from '../hooks/useSettings.ts'
import { formatPeriodLabel, formatRupiah } from '../services/formatters.ts'
import type {
  BillingPeriod,
  Member,
  PaymentRecord,
} from '../types/models.ts'

interface PeriodSummary {
  target: number
  collected: number
  outstanding: number
}

function summarize(records: PaymentRecord[]): PeriodSummary {
  const billable = records.filter((record) => record.status !== 'exempt')

  return {
    target: billable.reduce((total, record) => total + record.base_amount, 0),
    collected: billable.reduce(
      (total, record) =>
        total +
        Math.min(record.base_amount, record.credit_applied + record.amount_paid),
      0,
    ),
    outstanding: billable.reduce(
      (total, record) =>
        total +
        Math.max(
          record.base_amount - record.credit_applied - record.amount_paid,
          0,
        ),
      0,
    ),
  }
}

export function HistoryPage() {
  const periods = useBillingPeriods()
  const members = useMembers()
  const settings = useSettings()
  const allRecords = useAllPaymentRecords()

  const [detailPeriod, setDetailPeriod] = useState<BillingPeriod | null>(null)
  const [activeRecord, setActiveRecord] = useState<PaymentRecord | null>(null)

  const periodList = periods ?? []
  const memberList = members ?? []
  const recordList = allRecords ?? []

  const memberById = new Map<number, Member>()
  for (const member of memberList) {
    if (member.id != null) {
      memberById.set(member.id, member)
    }
  }

  const recordsByPeriod = new Map<number, PaymentRecord[]>()
  for (const record of recordList) {
    const bucket = recordsByPeriod.get(record.period_id)
    if (bucket) {
      bucket.push(record)
    } else {
      recordsByPeriod.set(record.period_id, [record])
    }
  }

  const totalSurplus = periodList.reduce(
    (total, period) => total + period.rounding_surplus,
    0,
  )

  const detailRecords = detailPeriod
    ? [...(recordsByPeriod.get(detailPeriod.id ?? -1) ?? [])].sort(
        (left, right) => {
          const leftName = memberById.get(left.member_id)?.name ?? ''
          const rightName = memberById.get(right.member_id)?.name ?? ''
          return leftName.localeCompare(rightName)
        },
      )
    : []

  const activeMember = activeRecord
    ? (memberById.get(activeRecord.member_id) ?? null)
    : null

  return (
    <div className="space-y-4">
      <RetroCard className="p-4">
        <p className="text-xs font-extrabold uppercase tracking-wide">
          Total Surplus Pembulatan
        </p>
        <p className="numeric mt-1 text-2xl font-bold">
          {formatRupiah(totalSurplus)}
        </p>
        <p className="mt-1 text-xs font-medium">
          Akumulasi dari {periodList.length} periode tagihan.
        </p>
      </RetroCard>

      {periodList.length === 0 ? (
        <RetroCard className="p-4">
          <p className="text-sm font-bold">Belum ada riwayat tagihan.</p>
          <p className="mt-1 text-xs font-medium">
            Periode yang sudah dibuat akan tampil di sini.
          </p>
        </RetroCard>
      ) : (
        <div className="space-y-3">
          {periodList.map((period) => {
            const periodRecords = recordsByPeriod.get(period.id ?? -1) ?? []
            const summary = summarize(periodRecords)
            const settled =
              period.status === 'closed' ||
              (summary.target > 0 && summary.outstanding === 0)

            return (
              <RetroCard key={period.id ?? period.period_key} className="p-3">
                <button
                  type="button"
                  className="w-full text-left"
                  onClick={() => setDetailPeriod(period)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">
                        {formatPeriodLabel(period.period_key)}
                      </p>
                      <p className="text-xs font-medium">
                        {period.member_count} penghuni •{' '}
                        {formatRupiah(period.base_amount)}/orang
                      </p>
                    </div>
                    <RetroBadge
                      variant={settled ? 'lunas' : 'potong-deposit'}
                    >
                      {settled ? 'LUNAS' : 'BERJALAN'}
                    </RetroBadge>
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                    <span>Total tagihan</span>
                    <span className="numeric text-right font-bold">
                      {formatRupiah(period.total_bill)}
                    </span>
                    <span>Terkumpul</span>
                    <span className="numeric text-right font-bold">
                      {formatRupiah(summary.collected)}
                    </span>
                    <span>Surplus pembulatan</span>
                    <span className="numeric text-right font-bold">
                      {formatRupiah(period.rounding_surplus)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-end gap-1 text-xs font-bold">
                    Lihat detail
                    <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
                  </div>
                </button>
              </RetroCard>
            )
          })}
        </div>
      )}

      <RetroBottomSheet
        open={detailPeriod != null}
        onClose={() => setDetailPeriod(null)}
        title="Detail Periode"
        description={
          detailPeriod ? formatPeriodLabel(detailPeriod.period_key) : undefined
        }
      >
        {detailPeriod == null ? null : detailRecords.length === 0 ? (
          <p className="text-sm font-medium">
            Tidak ada catatan pembayaran pada periode ini.
          </p>
        ) : (
          <div className="space-y-3">
            {detailRecords.map((record) => (
              <MemberPaymentRow
                key={record.id ?? `${record.period_id}-${record.member_id}`}
                record={record}
                member={memberById.get(record.member_id)}
                period={detailPeriod}
                settings={settings}
                onOpen={(nextRecord) => setActiveRecord(nextRecord)}
              />
            ))}
          </div>
        )}
      </RetroBottomSheet>

      {activeRecord ? (
        <PaymentBottomSheet
          open
          onClose={() => setActiveRecord(null)}
          record={activeRecord}
          member={activeMember}
        />
      ) : null}
    </div>
  )
}
