const GHANA_TZ = "Africa/Accra"

export function formatGhanaDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: GHANA_TZ,
  })
}

export function formatGhanaClock(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: GHANA_TZ,
  })
}

export function formatGhanaWindow(startIso: string, endIso: string): string {
  return `${formatGhanaClock(startIso)} – ${formatGhanaClock(endIso)}`
}

export function formatGhanaDateLong(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: GHANA_TZ,
  })
}

export function isWithinWindow(startIso: string, endIso: string): boolean {
  const now = Date.now()
  const start = new Date(startIso).getTime()
  const end = new Date(endIso).getTime()
  return start <= now && now <= end
}

export function findActiveWindow<T extends { start_at: string; end_at: string }>(
  windows: T[]
): T | undefined {
  return windows.find((w) => isWithinWindow(w.start_at, w.end_at))
}
