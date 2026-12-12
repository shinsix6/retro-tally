import { useState } from 'react'
import { Plus } from 'lucide-react'
import { RetroBadge } from '../components/ui/RetroBadge.tsx'
import { RetroButton } from '../components/ui/RetroButton.tsx'
import { RetroCard } from '../components/ui/RetroCard.tsx'
import { MemberFormSheet } from '../components/features/MemberFormSheet.tsx'
import { useLanguage } from '../hooks/useLanguage.ts'
import { useMembers } from '../hooks/useMembers.ts'
import { formatRupiah } from '../services/formatters.ts'
import type { Member } from '../types/models.ts'

export function MembersPage() {
  const { t } = useLanguage()
  const members = useMembers()
  const memberList = members ?? []

  const [formOpen, setFormOpen] = useState(false)
  const [editingMember, setEditingMember] = useState<Member | null>(null)

  const activeCount = memberList.filter((member) => member.is_active).length

  function openCreate() {
    setEditingMember(null)
    setFormOpen(true)
  }

  function openEdit(member: Member) {
    setEditingMember(member)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditingMember(null)
  }

  return (
    <div className="space-y-4">
      <RetroCard className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide">
              {t('members.total')}
            </p>
            <p className="numeric mt-0.5 text-2xl font-bold">
              {memberList.length}
            </p>
            <p className="mt-1 text-xs font-medium">
              {t('members.activeInactive', {
                active: activeCount,
                inactive: memberList.length - activeCount,
              })}
            </p>
          </div>
          <RetroBadge variant="deposit">{t('badge.resident')}</RetroBadge>
        </div>

        <RetroButton
          variant="primary"
          fullWidth
          className="mt-3"
          onClick={openCreate}
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" />
          {t('members.add')}
        </RetroButton>
      </RetroCard>

      {memberList.length === 0 ? (
        <RetroCard className="p-4">
          <p className="text-sm font-bold">{t('members.emptyTitle')}</p>
          <p className="mt-1 text-xs font-medium">
            {t('members.emptyBody')}
          </p>
        </RetroCard>
      ) : (
        <div className="space-y-3">
          {memberList.map((member) => (
            <RetroCard key={member.id ?? member.name} className="p-3">
              <button
                type="button"
                className="w-full text-left"
                onClick={() => openEdit(member)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{member.name}</p>
                    <p className="truncate text-xs font-medium">
                      {member.room_number || t('members.noRoom')}
                    </p>
                    <p className="numeric truncate text-xs font-medium">
                      {member.phone ? `+${member.phone}` : t('members.noPhone')}
                    </p>
                  </div>
                  <RetroBadge
                    variant={member.is_active ? 'lunas' : 'dibebaskan'}
                  >
                    {member.is_active
                      ? t('badge.active')
                      : t('badge.inactive')}
                  </RetroBadge>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1">
                  {member.credit_balance > 0 ? (
                    <RetroBadge variant="deposit">
                      {t('members.deposit', {
                        amount: formatRupiah(member.credit_balance),
                      })}
                    </RetroBadge>
                  ) : (
                    <span className="text-xs font-medium">
                      {t('members.noDeposit')}
                    </span>
                  )}
                </div>
              </button>
            </RetroCard>
          ))}
        </div>
      )}

      {formOpen ? (
        <MemberFormSheet
          key={editingMember?.id ?? 'new-member'}
          open
          onClose={closeForm}
          member={editingMember}
        />
      ) : null}
    </div>
  )
}
