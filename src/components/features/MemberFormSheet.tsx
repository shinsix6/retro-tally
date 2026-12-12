import { useState } from 'react'
import { RetroBottomSheet } from '../ui/RetroBottomSheet.tsx'
import { RetroButton } from '../ui/RetroButton.tsx'
import { RetroInput } from '../ui/RetroInput.tsx'
import { addMember, updateMember } from '../../services/memberService.ts'
import type { Member } from '../../types/models.ts'

export interface MemberFormSheetProps {
  open: boolean
  onClose: () => void
  member: Member | null
}

export function MemberFormSheet({
  open,
  onClose,
  member,
}: MemberFormSheetProps) {
  const [name, setName] = useState(member?.name ?? '')
  const [roomNumber, setRoomNumber] = useState(member?.room_number ?? '')
  const [phone, setPhone] = useState(member?.phone ?? '')
  const [isActive, setIsActive] = useState(member?.is_active ?? true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    setIsSaving(true)
    setError(null)
    try {
      if (member?.id != null) {
        await updateMember(member.id, {
          name,
          room_number: roomNumber,
          phone,
          is_active: isActive,
        })
      } else {
        await addMember({
          name,
          room_number: roomNumber,
          phone,
          is_active: isActive,
        })
      }
      onClose()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Gagal menyimpan penghuni.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const footer = (
    <RetroButton
      variant="primary"
      fullWidth
      onClick={handleSave}
      disabled={isSaving}
    >
      {isSaving ? 'Menyimpan...' : 'Simpan Penghuni'}
    </RetroButton>
  )

  return (
    <RetroBottomSheet
      open={open}
      onClose={onClose}
      title={member ? 'Ubah Penghuni' : 'Tambah Penghuni'}
      description="Data penghuni tersimpan lokal di perangkat ini."
      footer={footer}
    >
      <div className="space-y-4">
        <RetroInput
          label="Nama penghuni"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Contoh: Andi"
        />

        <RetroInput
          label="Nomor kamar"
          value={roomNumber}
          onChange={(event) => setRoomNumber(event.target.value)}
          placeholder="Contoh: Kamar 04"
        />

        <RetroInput
          label="Nomor WhatsApp"
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="0812-3456-789"
          hint="Nomor dinormalisasi otomatis ke format 628xxx."
        />

        <div>
          <p className="mb-1 text-xs font-extrabold uppercase tracking-wide">
            Status penghuni
          </p>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Status penghuni">
            <RetroButton
              variant={isActive ? 'primary' : 'neutral'}
              size="sm"
              aria-pressed={isActive}
              onClick={() => setIsActive(true)}
            >
              Aktif
            </RetroButton>
            <RetroButton
              variant={isActive ? 'neutral' : 'secondary'}
              size="sm"
              aria-pressed={!isActive}
              onClick={() => setIsActive(false)}
            >
              Nonaktif
            </RetroButton>
          </div>
        </div>

        {error ? (
          <p role="alert" className="text-xs font-bold">
            {error}
          </p>
        ) : null}
      </div>
    </RetroBottomSheet>
  )
}
