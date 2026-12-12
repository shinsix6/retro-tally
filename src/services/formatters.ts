const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
})

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

/**
 * Formats an IDR amount as `Rp30.000` with Indonesian thousands separators.
 * Numbers are truncated to whole rupiah before formatting.
 */
export function formatRupiah(value: number): string {
  if (!Number.isFinite(value)) {
    return 'Rp0'
  }

  const amount = Math.trunc(value)
  const sign = amount < 0 ? '-' : ''
  return `${sign}Rp${rupiahFormatter.format(Math.abs(amount))}`
}

/**
 * Converts a `YYYY-MM` period key into a Bahasa Indonesia label such as
 * `Desember 2026`. Returns the input unchanged when it is not a valid key.
 */
export function formatPeriodLabel(periodKey: string): string {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(periodKey)
  if (!match) {
    return periodKey
  }

  const monthName = INDONESIAN_MONTHS[Number(match[2]) - 1]
  return `${monthName} ${match[1]}`
}

/**
 * Formats an ISO timestamp as a readable Bahasa Indonesia date and time, or
 * `Belum pernah` when the value is empty or invalid.
 */
export function formatDateTime(value: string | null): string {
  if (!value) {
    return 'Belum pernah'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Belum pernah'
  }

  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(date)
}

/**
 * Normalizes an Indonesian phone number to the `628xxx` international format
 * used by `wa.me`, accepting inputs such as `0812-3456-789` or `+62 812 3456 789`.
 */
export function normalizeIndoPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (!digits) {
    return ''
  }

  const national = (digits.startsWith('62') ? digits.slice(2) : digits).replace(
    /^0+/,
    '',
  )
  if (!national) {
    return ''
  }

  return `62${national}`
}
