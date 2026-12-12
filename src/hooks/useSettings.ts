import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/database.ts'
import { SETTINGS_ID } from '../db/seed.ts'
import type { AppSetting } from '../types/models.ts'

export function useSettings(): AppSetting | undefined {
  return useLiveQuery(() => db.settings.get(SETTINGS_ID), [])
}
