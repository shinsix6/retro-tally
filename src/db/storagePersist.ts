/**
 * Requests persistent (non-evictable) browser storage so IndexedDB data
 * survives storage pressure. Must be called once at app startup.
 */
export async function initStoragePersistence(): Promise<boolean> {
  if (!navigator.storage?.persist) {
    return false
  }

  try {
    if (await navigator.storage.persisted()) {
      return true
    }
    return await navigator.storage.persist()
  } catch {
    return false
  }
}
