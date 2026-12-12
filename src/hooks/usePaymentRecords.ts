import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/database.ts'
import type { PaymentRecord } from '../types/models.ts'

export function usePaymentRecords(
  periodId: number | null,
): PaymentRecord[] | undefined {
  return useLiveQuery(
    () =>
      periodId == null
        ? Promise.resolve<PaymentRecord[]>([])
        : db.payment_records.where('period_id').equals(periodId).toArray(),
    [periodId],
  )
}

export function useAllPaymentRecords(): PaymentRecord[] | undefined {
  return useLiveQuery(() => db.payment_records.toArray(), [])
}
