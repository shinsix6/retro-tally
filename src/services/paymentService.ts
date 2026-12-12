import { db } from '../db/database.ts'
import type {
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
} from '../types/models.ts'
import { assertNonNegativeInteger } from './validation.ts'

export type OverpaymentAction = 'carried_forward' | 'returned'

export interface RecordCustomPaymentInput {
  recordId: number
  amount_paid: number
  overpayment_action?: OverpaymentAction
  method: PaymentMethod
  notes?: string
}

interface PaymentUpdate {
  amountPaid: number
  overpaymentAction: OverpaymentAction
  method: PaymentMethod | null
  notes: string
}

function resolveStatus(
  record: PaymentRecord,
  amountPaid: number,
): PaymentStatus {
  const settled = record.credit_applied + amountPaid
  if (settled >= record.base_amount) {
    return 'paid'
  }
  if (settled > 0) {
    return 'partial'
  }
  return 'unpaid'
}

async function applyPaymentUpdate(
  record: PaymentRecord,
  update: PaymentUpdate,
): Promise<PaymentRecord> {
  if (record.id == null) {
    throw new Error('Catatan pembayaran tidak ditemukan.')
  }

  const member = await db.members.get(record.member_id)
  if (!member) {
    throw new Error('Penghuni tidak ditemukan.')
  }

  const due = record.base_amount - record.credit_applied
  const overpayment = Math.max(0, update.amountPaid - due)
  const carriedForward =
    update.overpaymentAction === 'carried_forward' ? overpayment : 0
  const changeReturned =
    update.overpaymentAction === 'returned' ? overpayment : 0

  const creditDelta = carriedForward - record.carried_forward
  const nextBalance = member.credit_balance + creditDelta
  if (nextBalance < 0) {
    throw new Error(
      'Saldo deposit penghuni tidak cukup untuk membatalkan kelebihan pembayaran.',
    )
  }

  const status = resolveStatus(record, update.amountPaid)
  const now = new Date().toISOString()
  const updated: PaymentRecord = {
    ...record,
    amount_paid: update.amountPaid,
    carried_forward: carriedForward,
    change_returned: changeReturned,
    status,
    method: update.amountPaid > 0 ? update.method : null,
    notes: update.notes,
    paid_at: status === 'unpaid' ? null : (record.paid_at ?? now),
    updated_at: now,
  }

  await db.payment_records.put(updated)
  if (creditDelta !== 0) {
    await db.members.update(record.member_id, { credit_balance: nextBalance })
  }

  return updated
}

/**
 * One-tap `Bayar Pas`: marks the record as paid for the remaining amount due
 * after deposit credit, discarding any previously carried-forward overpayment.
 */
export async function markAsExactPaid(
  recordId: number,
  method: PaymentMethod,
): Promise<PaymentRecord> {
  return db.transaction('rw', db.payment_records, db.members, async () => {
    const record = await db.payment_records.get(recordId)
    if (!record) {
      throw new Error('Catatan pembayaran tidak ditemukan.')
    }

    return applyPaymentUpdate(record, {
      amountPaid: Math.max(record.base_amount - record.credit_applied, 0),
      overpaymentAction: 'returned',
      method,
      notes: record.notes,
    })
  })
}

/**
 * Records an arbitrary cash amount. Payments above the remaining due either
 * become member deposit (`carried_forward`) or are returned as change. Any
 * carried-forward credit from a previous version of the record is rolled back
 * first so edits keep `member.credit_balance` accurate.
 */
export async function recordCustomPayment(
  input: RecordCustomPaymentInput,
): Promise<PaymentRecord> {
  assertNonNegativeInteger(
    input.amount_paid,
    'Nominal pembayaran harus berupa bilangan bulat tidak negatif.',
  )

  return db.transaction('rw', db.payment_records, db.members, async () => {
    const record = await db.payment_records.get(input.recordId)
    if (!record) {
      throw new Error('Catatan pembayaran tidak ditemukan.')
    }

    return applyPaymentUpdate(record, {
      amountPaid: input.amount_paid,
      overpaymentAction: input.overpayment_action ?? 'carried_forward',
      method: input.method,
      notes: input.notes ?? record.notes,
    })
  })
}

/**
 * Toggles the manual exemption flag. Financial fields are preserved, so
 * un-exempting recomputes the status from deposit credit and cash paid.
 */
export async function toggleExemptStatus(
  recordId: number,
): Promise<PaymentRecord> {
  return db.transaction('rw', db.payment_records, async () => {
    const record = await db.payment_records.get(recordId)
    if (!record) {
      throw new Error('Catatan pembayaran tidak ditemukan.')
    }

    const status =
      record.status === 'exempt'
        ? resolveStatus(record, record.amount_paid)
        : 'exempt'
    const updated: PaymentRecord = {
      ...record,
      status,
      updated_at: new Date().toISOString(),
    }

    await db.payment_records.put(updated)
    return updated
  })
}

/**
 * Clears a manual payment and reverses its carried-forward deposit. Deposit
 * credit applied when the period was created is left intact, because it was
 * already deducted from the member balance.
 */
export async function resetPaymentRecord(
  recordId: number,
): Promise<PaymentRecord> {
  return db.transaction('rw', db.payment_records, db.members, async () => {
    const record = await db.payment_records.get(recordId)
    if (!record) {
      throw new Error('Catatan pembayaran tidak ditemukan.')
    }

    const member = await db.members.get(record.member_id)
    if (!member) {
      throw new Error('Penghuni tidak ditemukan.')
    }

    const nextBalance = member.credit_balance - record.carried_forward
    if (nextBalance < 0) {
      throw new Error(
        'Saldo deposit penghuni tidak cukup untuk mereset pembayaran ini.',
      )
    }

    const status = resolveStatus(record, 0)
    const now = new Date().toISOString()
    const updated: PaymentRecord = {
      ...record,
      amount_paid: 0,
      carried_forward: 0,
      change_returned: 0,
      status,
      method: null,
      notes: '',
      paid_at: status === 'paid' ? (record.paid_at ?? now) : null,
      updated_at: now,
    }

    await db.payment_records.put(updated)
    if (record.carried_forward !== 0) {
      await db.members.update(record.member_id, { credit_balance: nextBalance })
    }

    return updated
  })
}

function resolveStatusForAmounts(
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

async function syncPeriodSummary(periodId: number): Promise<void> {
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
 * Adjusts one record's base bill (individual/prorata change). Deposit credit
 * is capped at the new base amount, and overpayment or refund is reconciled
 * against the member balance before the parent period is recalculated.
 */
export async function updateRecordBaseAmount(
  recordId: number,
  newBaseAmount: number,
): Promise<PaymentRecord> {
  assertNonNegativeInteger(
    newBaseAmount,
    'Tagihan dasar harus berupa bilangan bulat tidak negatif.',
  )

  return db.transaction(
    'rw',
    db.payment_records,
    db.members,
    db.billing_periods,
    async () => {
      const record = await db.payment_records.get(recordId)
      if (!record) {
        throw new Error('Catatan pembayaran tidak ditemukan.')
      }

      const member = await db.members.get(record.member_id)
      if (!member) {
        throw new Error('Penghuni tidak ditemukan.')
      }

      const creditApplied = Math.min(record.credit_applied, newBaseAmount)
      const creditRefund = record.credit_applied - creditApplied
      const newDue = Math.max(0, newBaseAmount - creditApplied)
      const overpayment = Math.max(0, record.amount_paid - newDue)
      const keepAsDeposit = record.change_returned === 0
      const carriedForward = keepAsDeposit ? overpayment : 0
      const changeReturned = keepAsDeposit ? 0 : overpayment
      const creditDelta =
        creditRefund + carriedForward - record.carried_forward

      const nextBalance = member.credit_balance + creditDelta
      if (nextBalance < 0) {
        throw new Error(
          'Saldo deposit penghuni tidak cukup untuk mengubah tagihan ini.',
        )
      }

      const status = resolveStatusForAmounts(
        newBaseAmount,
        creditApplied,
        record.amount_paid,
        record.status,
      )
      const now = new Date().toISOString()
      const updated: PaymentRecord = {
        ...record,
        base_amount: newBaseAmount,
        credit_applied: creditApplied,
        carried_forward: carriedForward,
        change_returned: changeReturned,
        status,
        paid_at:
          status === 'paid'
            ? (record.paid_at ?? now)
            : status === 'unpaid' &&
                record.amount_paid === 0 &&
                creditApplied === 0
              ? null
              : record.paid_at,
        updated_at: now,
      }

      await db.payment_records.put(updated)
      if (creditDelta !== 0) {
        await db.members.update(record.member_id, {
          credit_balance: nextBalance,
        })
      }

      await syncPeriodSummary(record.period_id)
      return updated
    },
  )
}

/**
 * Removes a resident's record from a period. Deposit credit that was applied
 * is refunded, carried-forward overpayment is rolled back, and the parent
 * period's count, surplus, and status are recalculated.
 */
export async function removeRecordFromPeriod(recordId: number): Promise<void> {
  await db.transaction(
    'rw',
    db.payment_records,
    db.members,
    db.billing_periods,
    async () => {
      const record = await db.payment_records.get(recordId)
      if (!record) {
        throw new Error('Catatan pembayaran tidak ditemukan.')
      }

      const member = await db.members.get(record.member_id)
      if (member) {
        const delta = record.credit_applied - record.carried_forward
        await db.members.update(record.member_id, {
          credit_balance: Math.max(0, member.credit_balance + delta),
        })
      }

      await db.payment_records.delete(recordId)
      await syncPeriodSummary(record.period_id)
    },
  )
}
