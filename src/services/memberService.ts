import { db } from '../db/database.ts'
import type { Member } from '../types/models.ts'
import { normalizeIndoPhone } from './formatters.ts'
import { assertInteger, assertNonNegativeInteger } from './validation.ts'

export interface AddMemberInput {
  name: string
  room_number?: string
  phone?: string
  credit_balance?: number
  is_active?: boolean
}

export interface UpdateMemberInput {
  name?: string
  room_number?: string
  phone?: string
  is_active?: boolean
}

export async function addMember(input: AddMemberInput): Promise<Member> {
  const name = input.name.trim()
  if (!name) {
    throw new Error('Nama penghuni wajib diisi.')
  }

  const creditBalance = input.credit_balance ?? 0
  assertNonNegativeInteger(
    creditBalance,
    'Saldo deposit harus berupa bilangan bulat tidak negatif.',
  )

  const member: Member = {
    name,
    room_number: input.room_number?.trim() ?? '',
    phone: normalizeIndoPhone(input.phone ?? ''),
    credit_balance: creditBalance,
    is_active: input.is_active ?? true,
    created_at: new Date().toISOString(),
  }

  return db.transaction('rw', db.members, async () => {
    const id = await db.members.add(member)
    return { ...member, id }
  })
}

export async function updateMember(
  memberId: number,
  input: UpdateMemberInput,
): Promise<Member> {
  return db.transaction('rw', db.members, async () => {
    const member = await db.members.get(memberId)
    if (!member) {
      throw new Error('Penghuni tidak ditemukan.')
    }

    const patch: Partial<Member> = {}
    if (input.name !== undefined) {
      const name = input.name.trim()
      if (!name) {
        throw new Error('Nama penghuni wajib diisi.')
      }
      patch.name = name
    }
    if (input.room_number !== undefined) {
      patch.room_number = input.room_number.trim()
    }
    if (input.phone !== undefined) {
      patch.phone = normalizeIndoPhone(input.phone)
    }
    if (input.is_active !== undefined) {
      patch.is_active = input.is_active
    }

    await db.members.update(memberId, patch)
    return { ...member, ...patch }
  })
}

export async function toggleMemberActive(memberId: number): Promise<Member> {
  return db.transaction('rw', db.members, async () => {
    const member = await db.members.get(memberId)
    if (!member) {
      throw new Error('Penghuni tidak ditemukan.')
    }

    const isActive = !member.is_active
    await db.members.update(memberId, { is_active: isActive })
    return { ...member, is_active: isActive }
  })
}

/**
 * Adjusts a member's deposit balance by an integer delta. Negative deltas are
 * allowed for corrections, but the resulting balance may never go below zero.
 */
export async function adjustCreditBalance(
  memberId: number,
  delta: number,
): Promise<Member> {
  assertInteger(delta, 'Penyesuaian saldo harus berupa bilangan bulat.')

  return db.transaction('rw', db.members, async () => {
    const member = await db.members.get(memberId)
    if (!member) {
      throw new Error('Penghuni tidak ditemukan.')
    }

    const nextBalance = member.credit_balance + delta
    if (nextBalance < 0) {
      throw new Error('Saldo deposit tidak boleh negatif.')
    }

    await db.members.update(memberId, { credit_balance: nextBalance })
    return { ...member, credit_balance: nextBalance }
  })
}
