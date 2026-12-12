import { db } from '../db/database.ts'
import { SETTINGS_ID } from '../db/seed.ts'
import type { Language } from '../i18n/translations.ts'
import type { AppSetting, RoundingStep } from '../types/models.ts'
import { assertNonNegativeInteger } from './validation.ts'

const ROUNDING_STEPS: readonly RoundingStep[] = [100, 500, 1000]
const LANGUAGES: readonly Language[] = ['id', 'en']

export interface UpdateSettingsInput {
  kos_name?: string
  default_bill?: number
  rounding_step?: RoundingStep
  payment_account?: string
  language?: Language
}

export async function updateSettings(
  input: UpdateSettingsInput,
): Promise<AppSetting> {
  return db.transaction('rw', db.settings, async () => {
    const existing = await db.settings.get(SETTINGS_ID)
    if (!existing) {
      throw new Error('Pengaturan tidak ditemukan.')
    }

    const patch: Partial<AppSetting> = {}

    if (input.kos_name !== undefined) {
      const kosName = input.kos_name.trim()
      if (!kosName) {
        throw new Error('Nama kos wajib diisi.')
      }
      patch.kos_name = kosName
    }

    if (input.default_bill !== undefined) {
      assertNonNegativeInteger(
        input.default_bill,
        'Nominal tagihan harus berupa bilangan bulat tidak negatif.',
      )
      patch.default_bill = input.default_bill
    }

    if (input.rounding_step !== undefined) {
      if (!ROUNDING_STEPS.includes(input.rounding_step)) {
        throw new Error('Langkah pembulatan tidak valid.')
      }
      patch.rounding_step = input.rounding_step
    }

    if (input.payment_account !== undefined) {
      patch.payment_account = input.payment_account.trim()
    }

    if (input.language !== undefined) {
      if (!LANGUAGES.includes(input.language)) {
        throw new Error('Bahasa tidak valid.')
      }
      patch.language = input.language
    }

    await db.settings.update(SETTINGS_ID, patch)
    return { ...existing, ...patch }
  })
}
