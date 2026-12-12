import Dexie, { type EntityTable } from 'dexie'
import type {
  AppSetting,
  BillingPeriod,
  Member,
  PaymentRecord,
} from '../types/models.ts'

export class RetroTallyDB extends Dexie {
  members!: EntityTable<Member, 'id'>
  billing_periods!: EntityTable<BillingPeriod, 'id'>
  payment_records!: EntityTable<PaymentRecord, 'id'>
  settings!: EntityTable<AppSetting, 'id'>

  constructor() {
    super('RetroTallyDB')

    this.version(1).stores({
      members: '++id, name, is_active',
      billing_periods: '++id, &period_key, status, created_at',
      payment_records:
        '++id, period_id, member_id, status, &[period_id+member_id]',
      settings: 'id',
    })
  }
}

export const db = new RetroTallyDB()
