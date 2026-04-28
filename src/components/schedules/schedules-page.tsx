import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { CalendarDays, ChevronLeft, ChevronRight, MapPin } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

import { AnimatedListItem } from "@/components/ui/animated-list"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { BottomNav } from "@/components/zones/bottom-nav"
import { cn } from "@/lib/utils"
import {
  formatGhanaDate,
  formatGhanaWindow,
  isWithinWindow,
} from "@/lib/format-time"
import { useAllZones, useSchedules, useZone } from "@/lib/api"
import type { ScheduleListItem, ZoneListItem } from "@/lib/api"

const NEAR_RADIUS_KM = 5

type UserCoords = { lat: number; lng: number }

export function SchedulesPage() {
  const navigate = useNavigate()
  const { data, isLoading, isError, error } = useSchedules()
  const nearbyScheduleIds = useNearbyScheduleIds()

  return (
    <div className="relative min-h-svh bg-background pb-[calc(env(safe-area-inset-bottom)+8rem)]">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 pt-[max(env(safe-area-inset-top),3rem)]">
        <Header />

        {isLoading ? (
          <ListSkeleton />
        ) : isError ? (
          <Alert variant="destructive">
            <AlertTitle>Couldn't load schedules</AlertTitle>
            <AlertDescription>
              {error instanceof Error ? error.message : "Unknown error"}
            </AlertDescription>
          </Alert>
        ) : !data || data.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarDays />
              </EmptyMedia>
              <EmptyTitle>No upcoming schedules</EmptyTitle>
              <EmptyDescription>
                ECG hasn't published any active load management windows yet.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ScheduleList
            items={data}
            nearbyScheduleIds={nearbyScheduleIds}
            onSelect={(id) => navigate(`/schedules/${id}`)}
          />
        )}
      </div>

      <BottomNav />
    </div>
  )
}

function Header() {
  return (
    <header className="flex flex-col items-start gap-2">
      <div className="flex items-center gap-1">
        <Link
          to="/"
          aria-label="Back to feed"
          className="-ml-2 inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="font-serif text-[34px] leading-8 tracking-tight text-foreground">
          Schedules
        </h1>
      </div>
      <p className="text-sm text-muted-foreground">
        Active and upcoming ECG load management windows.
      </p>
    </header>
  )
}

function ScheduleList({
  items,
  nearbyScheduleIds,
  onSelect,
}: {
  items: ScheduleListItem[]
  nearbyScheduleIds: Set<string>
  onSelect: (id: string) => void
}) {
  const uniqueItems = useMemo(() => {
    const byId = new Map<string, ScheduleListItem>()
    for (const s of items) byId.set(s.id, s)
    return Array.from(byId.values())
  }, [items])

  return (
    <div className="flex flex-col gap-3">
      <AnimatePresence mode="wait">
        <motion.div className="flex flex-col gap-3">
          {uniqueItems.map((schedule, i) => (
            <AnimatedListItem key={schedule.id} delay={i * 0.04}>
              <ScheduleRow
                schedule={schedule}
                affectsYou={nearbyScheduleIds.has(schedule.id)}
                onSelect={onSelect}
              />
            </AnimatedListItem>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function ScheduleRow({
  schedule,
  affectsYou,
  onSelect,
}: {
  schedule: ScheduleListItem
  affectsYou: boolean
  onSelect: (id: string) => void
}) {
  const isActive = isWithinWindow(schedule.start_at, schedule.end_at)

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(schedule.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onSelect(schedule.id)
        }
      }}
      className={cn(
        "group flex w-full cursor-pointer flex-col gap-3 rounded-xl border bg-muted/40 p-4",
        "transition-colors hover:border-foreground/20 hover:bg-muted/60",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        affectsYou && "border-amber-500/40 bg-amber-500/5 hover:border-amber-500/60 hover:bg-amber-500/10 dark:border-amber-400/30 dark:bg-amber-400/5"
      )}
    >
      {affectsYou && (
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-amber-800 ring-1 ring-inset ring-amber-500/30 dark:text-amber-300 dark:ring-amber-400/30">
          <MapPin className="size-3" aria-hidden />
          Affects your area
        </span>
      )}
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <PingAvatar active={isActive} />
          <span className="truncate text-xs font-black uppercase tracking-wider text-muted-foreground">
            {formatGhanaDate(schedule.start_at)}
          </span>
        </div>
        <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
          {formatGhanaWindow(schedule.start_at, schedule.end_at)}
        </span>
      </header>

      <div className="flex flex-col gap-1">
        <h3
          className={cn(
            "font-serif text-base leading-tight tracking-tight",
            isActive ? "text-red-700 dark:text-red-400" : "text-foreground"
          )}
        >
          {schedule.title}
        </h3>
        {schedule.reason && (
          <p className="text-sm leading-snug text-muted-foreground">
            {schedule.reason}
          </p>
        )}
      </div>

      <footer className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <CalendarDays className="size-3" aria-hidden />
          {schedule.zone_count} zone{schedule.zone_count === 1 ? "" : "s"} affected
        </span>
        {isActive ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-red-700 dark:text-red-400">
            <span className="size-1.5 rounded-full bg-red-500" aria-hidden />
            In progress
          </span>
        ) : (
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
        )}
      </footer>
    </article>
  )
}

function PingAvatar({ active }: { active: boolean }) {
  const dot = active ? "bg-red-500" : "bg-muted-foreground"
  return (
    <span
      className="relative inline-flex size-5 items-center justify-center rounded-full"
      aria-hidden
    >
      <span className={cn("absolute inset-0 rounded-full opacity-10", dot)} />
      <span className={cn("absolute inset-1 rounded-full opacity-25", dot)} />
      <span className={cn("size-1.5 rounded-full", dot)} />
    </span>
  )
}

function useUserPositionPassive(): UserCoords | null {
  const [pos, setPos] = useState<UserCoords | null>(null)

  useEffect(() => {
    if (!("geolocation" in navigator) || !("permissions" in navigator)) return
    let cancelled = false

    navigator.permissions
      .query({ name: "geolocation" as PermissionName })
      .then((perm) => {
        if (cancelled || perm.state !== "granted") return
        navigator.geolocation.getCurrentPosition(
          (p) => {
            if (cancelled) return
            setPos({ lat: p.coords.latitude, lng: p.coords.longitude })
          },
          () => {},
          { enableHighAccuracy: false, timeout: 5_000, maximumAge: 60_000 }
        )
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [])

  return pos
}

function useNearbyScheduleIds(): Set<string> {
  const userPos = useUserPositionPassive()
  const allZones = useAllZones()

  const nearestZoneId = useMemo<string | undefined>(() => {
    if (!userPos || !allZones.data) return undefined
    const located = allZones.data.pages
      .flatMap((p) => p.items)
      .filter(
        (z): z is ZoneListItem & { lat: number; lng: number } =>
          typeof z.lat === "number" && typeof z.lng === "number"
      )
    let best: { id: string; distanceKm: number } | null = null
    for (const z of located) {
      const d = haversineKm(userPos, { lat: z.lat, lng: z.lng })
      if (!best || d < best.distanceKm) best = { id: z.id, distanceKm: d }
    }
    return best && best.distanceKm <= NEAR_RADIUS_KM ? best.id : undefined
  }, [userPos, allZones.data])

  const userZone = useZone(nearestZoneId)

  return useMemo(
    () => new Set(userZone.data?.upcoming_schedules.map((s) => s.id) ?? []),
    [userZone.data]
  )
}

function haversineKm(a: UserCoords, b: UserCoords): number {
  const R = 6371
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)))
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-[136px] rounded-xl" />
      ))}
    </div>
  )
}
