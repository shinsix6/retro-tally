import { db } from '../db/database.ts'
import { SETTINGS_ID } from '../db/seed.ts'
import type { Language } from '../i18n/translations.ts'
import { createTranslator } from '../i18n/translations.ts'
import type {
  AppSetting,
  BackupPayload,
  BillingPeriod,
  Member,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  RoundingStep,
} from '../types/models.ts'

export const BACKUP_VERSION = 1

const CSV_MIME_TYPE = 'text/csv;charset=utf-8'
const JSON_MIME_TYPE = 'application/json;charset=utf-8'

const CSV_HEADERS: Record<Language, readonly string[]> = {
  id: [
    'Nama',
    'Kamar',
    'Tagihan',
    'Potong Deposit',
    'Dibayar',
    'Deposit Bulan Depan',
    'Kembalian',
    'Status',
    'Metode',
    'Catatan',
    'Tanggal Bayar',
  ],
  en: [
    'Name',
    'Room',
    'Bill',
    'Credit Applied',
    'Paid',
    'Next Month Deposit',
    'Change Returned',
    'Status',
    'Method',
    'Notes',
    'Paid At',
  ],
}

const STATUS_LABELS: Record<
  Language,
  Record<PaymentStatus, string>
> = {
  id: {
    unpaid: 'BELUM BAYAR',
    partial: 'SEBAGIAN',
    paid: 'LUNAS',
    exempt: 'DIBEBASKAN',
  },
  en: {
    unpaid: 'UNPAID',
    partial: 'PARTIAL',
    paid: 'PAID',
    exempt: 'EXEMPT',
  },
}

const METHOD_LABELS: Record<
  Language,
  Record<PaymentMethod, string>
> = {
  id: {
    transfer: 'Transfer',
    cash: 'Cash',
    qris: 'QRIS',
  },
  en: {
    transfer: 'Transfer',
    cash: 'Cash',
    qris: 'QRIS',
  },
}

const PAYMENT_STATUSES: readonly PaymentStatus[] = [
  'unpaid',
  'partial',
  'paid',
  'exempt',
]

const PAYMENT_METHODS: readonly PaymentMethod[] = ['transfer', 'cash', 'qris']

const ROUNDING_STEPS: readonly RoundingStep[] = [100, 500, 1000]

const PERIOD_KEY_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/

function escapeCsv(value: string | number): string {
  const text = String(value)
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

function triggerDownload(
  content: string,
  fileName: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Downloads a monthly payment report as a UTF-8 CSV file. The byte order mark
 * is prepended so Excel and Google Sheets detect Indonesian characters
 * correctly. Member names are optional for callers that only have records.
 */
export function exportPeriodToCsv(
  period: BillingPeriod,
  records: PaymentRecord[],
  members: Member[] = [],
  language: Language = 'id',
): void {
  const t = createTranslator(language)
  const memberById = new Map<number, Member>()
  for (const member of members) {
    if (member.id != null) {
      memberById.set(member.id, member)
    }
  }

  const sorted = [...records].sort((left, right) => {
    const leftName = memberById.get(left.member_id)?.name ?? ''
    const rightName = memberById.get(right.member_id)?.name ?? ''
    return leftName.localeCompare(rightName)
  })

  const rows: ReadonlyArray<ReadonlyArray<string | number>> = [
    CSV_HEADERS[language],
    ...sorted.map((record) => {
      const member = memberById.get(record.member_id)
      return [
        member?.name ??
          t('format.residentFallback', { id: record.member_id }),
        member?.room_number ?? '',
        record.base_amount,
        record.credit_applied,
        record.amount_paid,
        record.carried_forward,
        record.change_returned,
        STATUS_LABELS[language][record.status],
        record.method ? METHOD_LABELS[language][record.method] : '',
        record.notes,
        record.paid_at ?? '',
      ]
    }),
  ]

  const csv = rows
    .map((row) => row.map(escapeCsv).join(','))
    .join('\r\n')
  const content = `\uFEFF${csv}`

  triggerDownload(
    content,
    `rekap-tagihan-${period.period_key}.csv`,
    CSV_MIME_TYPE,
  )
}

/**
 * Downloads a complete JSON snapshot of every local table and records the
 * backup timestamp in `settings.last_backup_at`.
 */
export async function exportFullBackupJson(): Promise<BackupPayload> {
  const exportedAt = new Date().toISOString()

  const payload = await db.transaction(
    'rw',
    db.members,
    db.billing_periods,
    db.payment_records,
    db.settings,
    async (): Promise<BackupPayload> => {
      const members = await db.members.toArray()
      const billingPeriods = await db.billing_periods.toArray()
      const paymentRecords = await db.payment_records.toArray()
      const settings = await db.settings.get(SETTINGS_ID)
      if (!settings) {
        throw new Error('Pengaturan tidak ditemukan.')
      }

      const updatedSettings: AppSetting = {
        ...settings,
        last_backup_at: exportedAt,
      }
      await db.settings.put(updatedSettings)

      return {
        version: BACKUP_VERSION,
        exported_at: exportedAt,
        members,
        billing_periods: billingPeriods,
        payment_records: paymentRecords,
        settings: [updatedSettings],
      }
    },
  )

  const stamp = exportedAt.slice(0, 16).replace('T', '-').replace(':', '')
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `backup-retro-tally-${stamp}.json`,
    JSON_MIME_TYPE,
  )

  return payload
}

type JsonObject = Record<string, unknown>

function invalid(message: string): never {
  throw new Error(`Backup tidak valid: ${message}`)
}

function asObject(value: unknown, context: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    invalid(`${context} harus berupa objek.`)
  }
  return value as JsonObject
}

function readArray(
  source: JsonObject,
  key: string,
  context: string,
): unknown[] {
  const value = source[key]
  if (!Array.isArray(value)) {
    invalid(`${context}.${key} harus berupa array.`)
  }
  return value
}

function readString(source: JsonObject, key: string, context: string): string {
  const value = source[key]
  if (typeof value !== 'string') {
    invalid(`${context}.${key} harus berupa teks.`)
  }
  return value
}

function readNullableString(
  source: JsonObject,
  key: string,
  context: string,
): string | null {
  const value = source[key]
  if (value === null) {
    return null
  }
  if (typeof value !== 'string') {
    invalid(`${context}.${key} harus berupa teks atau null.`)
  }
  return value
}

function readInteger(
  source: JsonObject,
  key: string,
  context: string,
  minimum = 0,
): number {
  const value = source[key]
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < minimum
  ) {
    invalid(`${context}.${key} harus berupa bilangan bulat ≥ ${minimum}.`)
  }
  return value
}

function readBoolean(
  source: JsonObject,
  key: string,
  context: string,
): boolean {
  const value = source[key]
  if (typeof value !== 'boolean') {
    invalid(`${context}.${key} harus berupa boolean.`)
  }
  return value
}

function readRoundingStep(
  source: JsonObject,
  key: string,
  context: string,
): RoundingStep {
  const value = readInteger(source, key, context)
  if (!ROUNDING_STEPS.includes(value as RoundingStep)) {
    invalid(`${context}.${key} tidak didukung.`)
  }
  return value as RoundingStep
}

function readPaymentStatus(
  source: JsonObject,
  key: string,
  context: string,
): PaymentStatus {
  const value = readString(source, key, context)
  if (!PAYMENT_STATUSES.includes(value as PaymentStatus)) {
    invalid(`${context}.${key} tidak dikenal.`)
  }
  return value as PaymentStatus
}

function readPaymentMethod(
  source: JsonObject,
  key: string,
  context: string,
): PaymentMethod | null {
  const value = source[key]
  if (value === null) {
    return null
  }
  if (
    typeof value !== 'string' ||
    !PAYMENT_METHODS.includes(value as PaymentMethod)
  ) {
    invalid(`${context}.${key} tidak dikenal.`)
  }
  return value as PaymentMethod
}

function readLanguage(source: JsonObject, context: string): Language {
  const value = source.language
  if (value === undefined) {
    return 'id'
  }
  if (value !== 'id' && value !== 'en') {
    invalid(`${context}.language tidak dikenal.`)
  }
  return value
}

function validateMember(value: unknown, index: number): Member {
  const context = `members[${index}]`
  const source = asObject(value, context)
  const name = readString(source, 'name', context).trim()
  if (!name) {
    invalid(`${context}.name tidak boleh kosong.`)
  }

  return {
    id: readInteger(source, 'id', context, 1),
    name,
    room_number: readString(source, 'room_number', context),
    phone: readString(source, 'phone', context),
    credit_balance: readInteger(source, 'credit_balance', context),
    is_active: readBoolean(source, 'is_active', context),
    created_at: readString(source, 'created_at', context),
  }
}

function validateBillingPeriod(value: unknown, index: number): BillingPeriod {
  const context = `billing_periods[${index}]`
  const source = asObject(value, context)
  const periodKey = readString(source, 'period_key', context)
  if (!PERIOD_KEY_PATTERN.test(periodKey)) {
    invalid(`${context}.period_key harus berformat YYYY-MM.`)
  }

  const status = readString(source, 'status', context)
  if (status !== 'open' && status !== 'closed') {
    invalid(`${context}.status tidak dikenal.`)
  }

  return {
    id: readInteger(source, 'id', context, 1),
    period_key: periodKey,
    total_bill: readInteger(source, 'total_bill', context),
    base_amount: readInteger(source, 'base_amount', context),
    member_count: readInteger(source, 'member_count', context),
    rounding_step: readRoundingStep(source, 'rounding_step', context),
    rounding_surplus: readInteger(source, 'rounding_surplus', context),
    status,
    created_at: readString(source, 'created_at', context),
    closed_at: readNullableString(source, 'closed_at', context),
  }
}

function validatePaymentRecord(value: unknown, index: number): PaymentRecord {
  const context = `payment_records[${index}]`
  const source = asObject(value, context)

  return {
    id: readInteger(source, 'id', context, 1),
    period_id: readInteger(source, 'period_id', context, 1),
    member_id: readInteger(source, 'member_id', context, 1),
    base_amount: readInteger(source, 'base_amount', context),
    credit_applied: readInteger(source, 'credit_applied', context),
    amount_paid: readInteger(source, 'amount_paid', context),
    carried_forward: readInteger(source, 'carried_forward', context),
    change_returned: readInteger(source, 'change_returned', context),
    status: readPaymentStatus(source, 'status', context),
    method: readPaymentMethod(source, 'method', context),
    notes: readString(source, 'notes', context),
    paid_at: readNullableString(source, 'paid_at', context),
    created_at: readString(source, 'created_at', context),
    updated_at: readString(source, 'updated_at', context),
  }
}

function validateSettings(value: unknown, index: number): AppSetting {
  const context = `settings[${index}]`
  const source = asObject(value, context)
  const id = readInteger(source, 'id', context, 1)
  if (id !== SETTINGS_ID) {
    invalid(`${context}.id harus ${SETTINGS_ID}.`)
  }

  const kosName = readString(source, 'kos_name', context).trim()
  if (!kosName) {
    invalid(`${context}.kos_name tidak boleh kosong.`)
  }

  return {
    id,
    kos_name: kosName,
    default_bill: readInteger(source, 'default_bill', context),
    rounding_step: readRoundingStep(source, 'rounding_step', context),
    payment_account: readString(source, 'payment_account', context),
    language: readLanguage(source, context),
    last_backup_at: readNullableString(source, 'last_backup_at', context),
  }
}

function validateBackupPayload(value: unknown): BackupPayload {
  const source = asObject(value, 'file backup')
  const version = readInteger(source, 'version', 'file backup', 1)
  if (version !== BACKUP_VERSION) {
    throw new Error(`Versi backup ${version} tidak didukung.`)
  }

  const exportedAt = readString(source, 'exported_at', 'file backup')
  if (Number.isNaN(Date.parse(exportedAt))) {
    invalid('file backup.exported_at bukan tanggal yang valid.')
  }

  const members = readArray(source, 'members', 'file backup').map(
    validateMember,
  )
  const billingPeriods = readArray(
    source,
    'billing_periods',
    'file backup',
  ).map(validateBillingPeriod)
  const paymentRecords = readArray(
    source,
    'payment_records',
    'file backup',
  ).map(validatePaymentRecord)
  const settings = readArray(source, 'settings', 'file backup').map(
    validateSettings,
  )

  if (settings.length !== 1) {
    invalid('settings harus berisi tepat satu pengaturan.')
  }

  const memberIds = new Set<number>()
  for (const member of members) {
    if (member.id == null) {
      invalid('members berisi id yang tidak valid.')
    }
    if (memberIds.has(member.id)) {
      invalid(`members.id ${member.id} duplikat.`)
    }
    memberIds.add(member.id)
  }

  const periodIds = new Set<number>()
  const periodKeys = new Set<string>()
  for (const period of billingPeriods) {
    if (period.id == null) {
      invalid('billing_periods berisi id yang tidak valid.')
    }
    if (periodIds.has(period.id)) {
      invalid(`billing_periods.id ${period.id} duplikat.`)
    }
    if (periodKeys.has(period.period_key)) {
      invalid(`billing_periods.period_key ${period.period_key} duplikat.`)
    }
    periodIds.add(period.id)
    periodKeys.add(period.period_key)
  }

  const recordIds = new Set<number>()
  const recordPairs = new Set<string>()
  for (const record of paymentRecords) {
    if (record.id == null) {
      invalid('payment_records berisi id yang tidak valid.')
    }
    if (recordIds.has(record.id)) {
      invalid(`payment_records.id ${record.id} duplikat.`)
    }
    recordIds.add(record.id)

    if (!periodIds.has(record.period_id)) {
      invalid(
        `payment_records.period_id ${record.period_id} tidak ditemukan.`,
      )
    }
    if (!memberIds.has(record.member_id)) {
      invalid(
        `payment_records.member_id ${record.member_id} tidak ditemukan.`,
      )
    }
    const pair = `${record.period_id}-${record.member_id}`
    if (recordPairs.has(pair)) {
      invalid(`payment_records duplikat untuk periode ${pair}.`)
    }
    recordPairs.add(pair)
  }

  return {
    version,
    exported_at: exportedAt,
    members,
    billing_periods: billingPeriods,
    payment_records: paymentRecords,
    settings,
  }
}

/**
 * Validates a `.json` backup file and atomically replaces the local database.
 * Dexie rolls the whole transaction back when any insert fails, so a corrupt
 * file can never leave the app with partially restored data.
 */
export async function importFullBackupJson(
  file: File,
): Promise<BackupPayload> {
  const text = await file.text()

  let parsed: unknown
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('File backup bukan JSON yang valid.')
  }

  const payload = validateBackupPayload(parsed)

  await db.transaction(
    'rw',
    db.members,
    db.billing_periods,
    db.payment_records,
    db.settings,
    async () => {
      await db.payment_records.clear()
      await db.billing_periods.clear()
      await db.members.clear()
      await db.settings.clear()

      await db.members.bulkPut(payload.members)
      await db.billing_periods.bulkPut(payload.billing_periods)
      await db.payment_records.bulkPut(payload.payment_records)
      await db.settings.bulkPut(payload.settings)
    },
  )

  return payload
}
