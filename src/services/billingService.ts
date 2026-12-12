import { db } from '../db/database.ts'
import { SETTINGS_ID } from '../db/seed.ts'
import type {
  BillingPeriod,
  Member,
  PaymentRecord,
  PaymentStatus,
  RoundingStep,
} from '../types/models.ts'
import {
  assertInteger,
  assertNonNegativeInteger,
} from './validation.ts'

const PERIOD_KEY_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/

export interface SplitBillResult {
  total_bill: number
  member_count: number
  rounding_step: number
  base_amount: number
  rounding_surplus: number
}

export interface CreateBillingPeriodInput {
  period_key: string
  total_bill: number
  rounding_step?: RoundingStep
}

export interface UpdateBillingPeriodInput {
  label?: string
  total_bill?: number
}

function resolveRecordStatus(
  baseAmount: number,
  creditApplied: number,
  amountPaid: number,
  current: PaymentStatus,
): PaymentStatus {
  if (current === 'exempt') {
    return 'exempt'
  }
  const settled = creditApplied + amountPaid
  if (settled >= baseAmount) {
    return 'paid'
  }
  if (settled > 0) {
    return 'partial'
  }
  return 'unpaid'
}

async function refreshPeriodTotals(periodId: number): Promise<void> {
  const period = await db.billing_periods.get(periodId)
  if (!period) {
    return
  }

  const records = await db.payment_records
    .where('period_id')
    .equals(periodId)
    .toArray()
  const totalBases = records.reduce(
    (total, record) => total + record.base_amount,
    0,
  )
  const allSettled =
    records.length > 0 &&
    records.every(
      (record) => record.status === 'paid' || record.status === 'exempt',
    )
  const now = new Date().toISOString()

  await db.billing_periods.update(periodId, {
    member_count: records.length,
    rounding_surplus: Math.max(0, totalBases - period.total_bill),
    status: allSettled ? 'closed' : 'open',
    closed_at: allSettled ? (period.closed_at ?? now) : null,
  })
}

/**
 * Splits an ISP bill across members, rounding each share up to the nearest
 * `roundingStep`. The difference between collected shares and the real bill is
 * reported separately as `rounding_surplus` and never added to member credit.
 */
export function calculateSplitBill(
  totalBill: number,
  memberCount: number,
  roundingStep: number,
): SplitBillResult {
  assertNonNegativeInteger(
    totalBill,
    'Total tagihan harus berupa bilangan bulat tidak negatif.',
  )
  assertInteger(memberCount, 'Jumlah penghuni harus berupa bilangan bulat.')
  assertInteger(roundingStep, 'Langkah pembulatan harus berupa bilangan bulat.')

  if (memberCount <= 0) {
    throw new Error('Jumlah penghuni harus lebih dari nol.')
  }
  if (roundingStep <= 0) {
    throw new Error('Langkah pembulatan harus lebih dari nol.')
  }

  const denominator = memberCount * roundingStep
  const roundedUnits = Math.floor((totalBill + denominator - 1) / denominator)
  const baseAmount = roundedUnits * roundingStep

  return {
    total_bill: totalBill,
    member_count: memberCount,
    rounding_step: roundingStep,
    base_amount: baseAmount,
    rounding_surplus: baseAmount * memberCount - totalBill,
  }
}

/**
 * Creates a billing period for all active members and generates one payment
 * record per member. Available deposit credit is applied immediately; members
 * whose bill is fully covered are marked paid without any cash payment.
 */
export async function createBillingPeriod(
  input: CreateBillingPeriodInput,
): Promise<BillingPeriod> {
  if (!PERIOD_KEY_PATTERN.test(input.period_key)) {
    throw new Error('Format periode harus YYYY-MM.')
  }
  assertNonNegativeInteger(
    input.total_bill,
    'Total tagihan harus berupa bilangan bulat tidak negatif.',
  )

  return db.transaction(
    'rw',
    db.billing_periods,
    db.payment_records,
    db.members,
    db.settings,
    async () => {
      const existing = await db.billing_periods
        .where('period_key')
        .equals(input.period_key)
        .first()
      if (existing) {
        throw new Error(`Periode ${input.period_key} sudah ada.`)
      }

      const settings = await db.settings.get(SETTINGS_ID)
      const roundingStep: RoundingStep =
        input.rounding_step ?? settings?.rounding_step ?? 500

      const members = (await db.members.toArray()).filter(
        (member): member is Member & { id: number } =>
          member.is_active && member.id != null,
      )
      if (members.length === 0) {
        throw new Error('Tidak ada penghuni aktif untuk ditagih.')
      }

      const split = calculateSplitBill(
        input.total_bill,
        members.length,
        roundingStep,
      )
      const now = new Date().toISOString()

      const period: BillingPeriod = {
        period_key: input.period_key,
        total_bill: split.total_bill,
        base_amount: split.base_amount,
        member_count: split.member_count,
        rounding_step: roundingStep,
        rounding_surplus: split.rounding_surplus,
        status: 'open',
        created_at: now,
        closed_at: null,
      }
      const periodId = await db.billing_periods.add(period)
      if (periodId == null) {
        throw new Error('Gagal menyimpan periode tagihan.')
      }

      const records = members.map((member): PaymentRecord => {
        const availableCredit = Math.max(member.credit_balance, 0)
        const creditApplied = Math.min(availableCredit, split.base_amount)
        const remaining = split.base_amount - creditApplied
        const status: PaymentStatus =
          remaining <= 0 ? 'paid' : creditApplied > 0 ? 'partial' : 'unpaid'

        return {
          period_id: periodId,
          member_id: member.id,
          base_amount: split.base_amount,
          credit_applied: creditApplied,
          amount_paid: 0,
          carried_forward: 0,
          change_returned: 0,
          status,
          method: null,
          notes: '',
          paid_at: status === 'paid' ? now : null,
          created_at: now,
          updated_at: now,
        }
      })

      for (const member of members) {
        const record = records.find((item) => item.member_id === member.id)
        if (!record || record.credit_applied === 0) {
          continue
        }
        await db.members.update(member.id, {
          credit_balance: Math.max(member.credit_balance, 0) - record.credit_applied,
        })
      }

      await db.payment_records.bulkAdd(records)
      return { ...period, id: periodId }
    },
  )
}

/**
 * Updates a period's month label and/or total bill. Every payment record is
 * re-split with the period's rounding step, and any previously carried-forward
 * overpayment is reconciled against the member's deposit balance.
 */
export async function updateBillingPeriod(
  periodId: number,
  input: UpdateBillingPeriodInput,
): Promise<BillingPeriod> {
  return db.transaction(
    'rw',
    db.billing_periods,
    db.payment_records,
    db.members,
    async () => {
      const period = await db.billing_periods.get(periodId)
      if (!period) {
        throw new Error('Periode tagihan tidak ditemukan.')
      }

      const nextKey = input.label?.trim() ?? period.period_key
      if (!PERIOD_KEY_PATTERN.test(nextKey)) {
        throw new Error('Format periode harus YYYY-MM.')
      }
      if (nextKey !== period.period_key) {
        const duplicate = await db.billing_periods
          .where('period_key')
          .equals(nextKey)
          .first()
        if (duplicate) {
          throw new Error(`Periode ${nextKey} sudah ada.`)
        }
      }

      const totalBill = input.total_bill ?? period.total_bill
      assertNonNegativeInteger(
        totalBill,
        'Total tagihan harus berupa bilangan bulat tidak negatif.',
      )

      const records = await db.payment_records
        .where('period_id')
        .equals(periodId)
        .toArray()

      if (records.length === 0) {
        const split = calculateSplitBill(
          totalBill,
          Math.max(period.member_count, 1),
          period.rounding_step,
        )
        await db.billing_periods.update(periodId, {
          period_key: nextKey,
          total_bill: totalBill,
          base_amount: split.base_amount,
          rounding_surplus: split.rounding_surplus,
        })
      } else {
        const split = calculateSplitBill(
          totalBill,
          records.length,
          period.rounding_step,
        )
        const baseAmount = split.base_amount
        const now = new Date().toISOString()

        for (const record of records) {
          if (record.id == null) {
            continue
          }

          const newDue = Math.max(0, baseAmount - record.credit_applied)
          const overpayment = Math.max(0, record.amount_paid - newDue)
          const keepAsDeposit = record.change_returned === 0
          const carriedForward = keepAsDeposit ? overpayment : 0
          const changeReturned = keepAsDeposit ? 0 : overpayment
          const creditDelta = carriedForward - record.carried_forward

          if (creditDelta !== 0) {
            const member = await db.members.get(record.member_id)
            if (member) {
              await db.members.update(record.member_id, {
                credit_balance: Math.max(
                  0,
                  member.credit_balance + creditDelta,
                ),
              })
            }
          }

          const status = resolveRecordStatus(
            baseAmount,
            record.credit_applied,
            record.amount_paid,
            record.status,
          )

          await db.payment_records.update(record.id, {
            base_amount: baseAmount,
            carried_forward: carriedForward,
            change_returned: changeReturned,
            status,
            paid_at:
              status === 'paid'
                ? (record.paid_at ?? now)
                : status === 'unpaid' &&
                    record.amount_paid === 0 &&
                    record.credit_applied === 0
                  ? null
                  : record.paid_at,
            updated_at: now,
          })
        }

        await db.billing_periods.update(periodId, {
          period_key: nextKey,
          total_bill: totalBill,
          base_amount: baseAmount,
        })
      }

      await refreshPeriodTotals(periodId)
      const updated = await db.billing_periods.get(periodId)
      if (!updated) {
        throw new Error('Periode tagihan tidak ditemukan.')
      }
      return updated
    },
  )
}

/**
 * Deletes a billing period. Deposit credit that was applied to the period is
 * returned to members, while carried-forward overpayments from the removed
 * records are reversed so no phantom credit remains.
 */
export async function deleteBillingPeriod(periodId: number): Promise<void> {
  await db.transaction(
    'rw',
    db.billing_periods,
    db.payment_records,
    db.members,
    async () => {
      const period = await db.billing_periods.get(periodId)
      if (!period) {
        throw new Error('Periode tagihan tidak ditemukan.')
      }

      const records = await db.payment_records
        .where('period_id')
        .equals(periodId)
        .toArray()
      const deltas = new Map<number, number>()

      for (const record of records) {
        const delta = record.credit_applied - record.carried_forward
        deltas.set(record.member_id, (deltas.get(record.member_id) ?? 0) + delta)
      }

      for (const [memberId, delta] of deltas) {
        if (delta === 0) {
          continue
        }
        const member = await db.members.get(memberId)
        if (!member) {
          continue
        }
        await db.members.update(memberId, {
          credit_balance: Math.max(0, member.credit_balance + delta),
        })
      }

      await db.payment_records.where('period_id').equals(periodId).delete()
      await db.billing_periods.delete(periodId)
    },
  )
}
