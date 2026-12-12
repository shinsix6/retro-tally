import type {
  AppSetting,
  BillingPeriod,
  Member,
  PaymentRecord,
} from '../types/models.ts'
import { formatPeriodLabel, formatRupiah } from './formatters.ts'

/**
 * Builds a personalized `wa.me` reminder link for a member with an outstanding
 * bill. Returns `null` when the member has no WhatsApp number on file.
 */
export function buildMemberReminderLink(
  record: PaymentRecord,
  period: BillingPeriod,
  member: Member,
  settings: AppSetting,
): string | null {
  if (!member.phone) {
    return null
  }

  const settled = record.credit_applied + record.amount_paid
  const remaining = Math.max(record.base_amount - settled, 0)

  const lines = [
    `Halo ${member.name},`,
    `Pengingat pembayaran Wi-Fi ${settings.kos_name} periode ${formatPeriodLabel(period.period_key)}.`,
    `Tagihan: ${formatRupiah(record.base_amount)}`,
  ]

  if (record.credit_applied > 0) {
    lines.push(`Potong deposit: ${formatRupiah(record.credit_applied)}`)
  }
  if (record.amount_paid > 0) {
    lines.push(`Sudah dibayar: ${formatRupiah(record.amount_paid)}`)
  }

  lines.push(`Sisa tagihan: ${formatRupiah(remaining)}`)

  if (settings.payment_account) {
    lines.push(`Pembayaran ke: ${settings.payment_account}`)
  }
  lines.push('Terima kasih.')

  return `https://wa.me/${member.phone}?text=${encodeURIComponent(lines.join('\n'))}`
}
