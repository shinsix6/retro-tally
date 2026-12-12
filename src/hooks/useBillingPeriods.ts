import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/database.ts'
import type { BillingPeriod } from '../types/models.ts'

export function useBillingPeriods(): BillingPeriod[] | undefined {
  return useLiveQuery(
    () => db.billing_periods.orderBy('period_key').reverse().toArray(),
    [],
  )
}
