import type { Language } from '../i18n/translations.ts'

export type RoundingStep = 100 | 500 | 1000

export type PaymentMethod = 'transfer' | 'cash' | 'qris'

export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'exempt'

export type BillingPeriodStatus = 'open' | 'closed'

export interface Member {
  id?: number // PK, auto-increment
  name: string
  room_number: string // Optional room label (e.g., "Kamar 04")
  phone: string // WhatsApp number normalized to 628xxx
  credit_balance: number // Active deposit balance in IDR (default: 0)
  is_active: boolean // Active residents included in new billing periods
  created_at: string // ISO 8601 timestamp
}

export interface BillingPeriod {
  id?: number // PK, auto-increment
  period_key: string // Month key "YYYY-MM", unique per period
  total_bill: number // Total ISP bill in IDR
  base_amount: number // Rounded per-member share in IDR
  member_count: number // Active members billed in this period
  rounding_step: RoundingStep // Rounding step used for the split
  rounding_surplus: number // base_amount * member_count - total_bill
  status: BillingPeriodStatus // open = current, closed = finalized history
  created_at: string // ISO 8601 timestamp
  closed_at: string | null // ISO 8601 timestamp
}

export interface PaymentRecord {
  id?: number // PK, auto-increment
  period_id: number // FK -> billing_periods.id
  member_id: number // FK -> members.id
  base_amount: number // Member share before deposit deduction
  credit_applied: number // Deposit deducted from member.credit_balance
  amount_paid: number // Cash/transfer actually received
  carried_forward: number // Overpayment kept as next-month deposit
  change_returned: number // Overpayment handed back in cash
  status: PaymentStatus
  method: PaymentMethod | null // null when settled entirely by deposit
  notes: string
  paid_at: string | null // ISO 8601 timestamp
  created_at: string // ISO 8601 timestamp
  updated_at: string // ISO 8601 timestamp
}

export interface AppSetting {
  id?: number // Single settings row, always id 1
  kos_name: string
  default_bill: number // Default monthly ISP bill in IDR
  rounding_step: RoundingStep
  payment_account: string // Bank/e-wallet details shown to members
  language: Language // Interface language (id default, en optional)
  last_backup_at: string | null // ISO 8601 timestamp
}

export interface BackupPayload {
  version: number
  exported_at: string // ISO 8601 timestamp
  members: Member[]
  billing_periods: BillingPeriod[]
  payment_records: PaymentRecord[]
  settings: AppSetting[]
}
