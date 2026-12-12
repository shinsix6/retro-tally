import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/database.ts'
import type { Member } from '../types/models.ts'

export function useMembers(): Member[] | undefined {
  return useLiveQuery(() => db.members.orderBy('name').toArray(), [])
}
