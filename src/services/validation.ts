export function assertInteger(value: number, message: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new Error(message)
  }
}

export function assertNonNegativeInteger(value: number, message: string): void {
  assertInteger(value, message)
  if (value < 0) {
    throw new Error(message)
  }
}
