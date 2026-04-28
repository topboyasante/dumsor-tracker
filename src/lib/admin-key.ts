import { useCallback, useSyncExternalStore } from "react"

const STORAGE_KEY = "odumsor.admin-key"

const listeners = new Set<() => void>()

function subscribe(cb: () => void) {
  listeners.add(cb)
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) cb()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener("storage", onStorage)
  }
}

function getSnapshot(): string | null {
  return localStorage.getItem(STORAGE_KEY)
}

function getServerSnapshot(): string | null {
  return null
}

function notify() {
  for (const cb of listeners) cb()
}

export function useAdminKey() {
  const key = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const setKey = useCallback((next: string) => {
    localStorage.setItem(STORAGE_KEY, next)
    notify()
  }, [])

  const clearKey = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    notify()
  }, [])

  return { key, setKey, clearKey }
}
