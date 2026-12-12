import { useState } from 'react'
import { RetroBottomSheet } from '../ui/RetroBottomSheet.tsx'
import { RetroButton } from '../ui/RetroButton.tsx'
import { RetroInput } from '../ui/RetroInput.tsx'
import { useLanguage } from '../../hooks/useLanguage.ts'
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
  const { t } = useLanguage()
  const [name, setName] = useState(member?.name ?? '')
  const [roomNumber, setRoomNumber] = useState(member?.room_number ?? '')
  const [phone, setPhone] = useState(member?.phone ?? '')
  const [isActive, setIsActive] = useState(member?.is_active ?? true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    if (isSubmitting) {
      return
    }
    setIsSubmitting(true)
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
        cause instanceof Error ? cause.message : t('memberForm.error'),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const footer = (
    <RetroButton
      variant="primary"
      fullWidth
      onClick={handleSave}
      disabled={isSubmitting}
    >
      {isSubmitting ? t('common.saving') : t('memberForm.save')}
    </RetroButton>
  )

  return (
    <RetroBottomSheet
      open={open}
      onClose={onClose}
      title={member ? t('memberForm.editTitle') : t('memberForm.addTitle')}
      description={t('memberForm.description')}
      footer={footer}
    >
      <div className="space-y-4">
        <RetroInput
          label={t('memberForm.name')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t('memberForm.namePlaceholder')}
        />

        <RetroInput
          label={t('memberForm.room')}
          value={roomNumber}
          onChange={(event) => setRoomNumber(event.target.value)}
          placeholder={t('memberForm.roomPlaceholder')}
        />

        <RetroInput
          label={t('memberForm.phone')}
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="0812-3456-789"
          hint={t('memberForm.phoneHint')}
        />

        <div>
          <p className="mb-1 text-xs font-extrabold uppercase tracking-wide">
            {t('memberForm.status')}
          </p>
          <div
            className="grid grid-cols-2 gap-2"
            role="group"
            aria-label={t('memberForm.status')}
          >
            <RetroButton
              variant={isActive ? 'primary' : 'neutral'}
              size="sm"
              aria-pressed={isActive}
              onClick={() => setIsActive(true)}
            >
              {t('memberForm.active')}
            </RetroButton>
            <RetroButton
              variant={isActive ? 'neutral' : 'secondary'}
              size="sm"
              aria-pressed={!isActive}
              onClick={() => setIsActive(false)}
            >
              {t('memberForm.inactive')}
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
