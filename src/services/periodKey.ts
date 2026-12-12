const PERIOD_KEY_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/

/** Returns the current month key such as `2026-12`. */
export function getCurrentPeriodKey(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

/** Returns the month key that follows the given `YYYY-MM` key. */
export function getNextPeriodKey(periodKey: string): string {
  const match = PERIOD_KEY_PATTERN.exec(periodKey)
  if (!match) {
    return getCurrentPeriodKey()
  }

  let year = Number(match[1])
  let month = Number(match[2]) + 1
  if (month > 12) {
    month = 1
    year += 1
  }

  return `${year}-${String(month).padStart(2, '0')}`
}
