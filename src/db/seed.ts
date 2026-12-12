import { db } from './database.ts'
import type { AppSetting } from '../types/models.ts'

export const SETTINGS_ID = 1

export const DEFAULT_SETTINGS: AppSetting = {
  id: SETTINGS_ID,
  kos_name: 'Kos Wi-Fi',
  default_bill: 300000,
  rounding_step: 500,
  payment_account: '',
  language: 'id',
  last_backup_at: null,
}

/**
 * Inserts the default settings row on first launch only. Existing user
 * values are never overwritten.
 */
export async function seedDefaultSettings(): Promise<void> {
  await db.transaction('rw', db.settings, async () => {
    const existing = await db.settings.get(SETTINGS_ID)
    if (existing) {
      if (!existing.language) {
        await db.settings.update(SETTINGS_ID, { language: 'id' })
      }
      return
    }
    await db.settings.add({ ...DEFAULT_SETTINGS })
  })
}
