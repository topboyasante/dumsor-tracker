import { useMemo } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, CalendarClock, MapPin } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { BottomNav } from "@/components/zones/bottom-nav"
import { cn } from "@/lib/utils"
import {
  formatGhanaDateLong,
  formatGhanaWindow,
  isWithinWindow,
} from "@/lib/format-time"
import { useSchedule } from "@/lib/api"
import type { ScheduleZoneResult } from "@/lib/api"

export function ScheduleDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data, isLoading, isError, error } = useSchedule(id)

  const zones = data?.areas ?? []

  return (
    <div className="relative min-h-svh bg-background pb-[calc(env(safe-area-inset-bottom)+8rem)]">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 pt-[max(env(safe-area-inset-top),3rem)]">
        <Link
          to="/schedules"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Schedules
        </Link>

        {isLoading ? (
          <DetailSkeleton />
        ) : isError ? (
          <Alert variant="destructive">
            <AlertTitle>Couldn't load schedule</AlertTitle>
            <AlertDescription>
              {error instanceof Error ? error.message : "Unknown error"}
            </AlertDescription>
          </Alert>
        ) : data ? (
          <>
            <ScheduleHeader
              title={data.title}
              reason={data.reason}
              startAt={data.start_at}
              endAt={data.end_at}
            />

            <Separator />

            <AffectedZones
              zones={zones}
              onSelect={(zoneId) => navigate(`/?zone=${zoneId}`)}
            />
          </>
        ) : null}
      </div>

      <BottomNav />
    </div>
  )
}

function ScheduleHeader({
  title,
  reason,
  startAt,
  endAt,
}: {
  title: string
  reason: string | null
  startAt: string
  endAt: string
}) {
  const isActive = isWithinWindow(startAt, endAt)

  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        {isActive && (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-red-500/10 px-2.5 py-1 text-[11px] font-medium tracking-wide text-red-700 dark:text-red-400">
            <span className="size-1.5 rounded-full bg-red-500" aria-hidden />
            In progress
          </span>
        )}
        <h1 className="font-serif text-[26px] leading-[1.1] tracking-tight text-foreground">
          {title}
        </h1>
        {reason && (
          <p className="text-sm leading-snug text-muted-foreground">{reason}</p>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-lg bg-muted/50 p-4">
        <div className="flex items-center gap-2 text-sm font-medium">
          <CalendarClock className="size-4 text-muted-foreground" aria-hidden />
          {formatGhanaDateLong(startAt)}
        </div>
        <div className="flex items-baseline justify-between gap-3 text-sm tabular-nums">
          <span className="text-muted-foreground">Window</span>
          <span className="font-medium">{formatGhanaWindow(startAt, endAt)}</span>
        </div>
      </div>
    </header>
  )
}

function AffectedZones({
  zones,
  onSelect,
}: {
  zones: ScheduleZoneResult[]
  onSelect: (zoneId: string) => void
}) {
  const uniqueZones = useMemo(() => {
    const byKey = new Map<string, ScheduleZoneResult>()
    for (const z of zones) {
      const k = z.zone_id ? `id:${z.zone_id}` : `raw:${z.raw_name}`
      if (!byKey.has(k)) byKey.set(k, z)
    }
    return Array.from(byKey.values())
  }, [zones])

  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-1.5 text-sm font-medium">
        <MapPin className="size-4 text-muted-foreground" aria-hidden />
        Affected zones
        <span className="ml-1 text-xs font-normal text-muted-foreground tabular-nums">
          ({uniqueZones.length})
        </span>
      </h2>

      {uniqueZones.length === 0 ? (
        <p className="rounded-md bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
          No zones in this schedule yet.
        </p>
      ) : (
        <>
          <Legend />
          <div className="flex flex-wrap gap-1.5">
          {uniqueZones.map((zone) => {
            const inSystem = !!zone.zone_id
            const label = zone.zone_name ?? zone.raw_name
            const key = zone.zone_id ? `id:${zone.zone_id}` : `raw:${zone.raw_name}`

            if (inSystem) {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelect(zone.zone_id!)}
                  title={
                    zone.zone_name !== zone.raw_name
                      ? `From "${zone.raw_name}"`
                      : undefined
                  }
                  className={cn(
                    "inline-flex items-center rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-500/20 transition-colors",
                    "hover:bg-green-500/15 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300",
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500/60"
                  )}
                >
                  {label}
                </button>
              )
            }
            return (
              <span
                key={key}
                className="inline-flex items-center rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground ring-1 ring-inset ring-border"
              >
                {label}
              </span>
            )
          })}
          </div>
        </>
      )}
    </section>
  )
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <span
          className="size-2 rounded-full bg-green-500"
          aria-hidden
        />
        Tracked on Odumsor. Tap to open
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span
          className="size-2 rounded-full bg-slate-400"
          aria-hidden
        />
        From ECG, not yet on Odumsor
      </span>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <Skeleton className="h-24 rounded-lg" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-12 rounded-md" />
        <Skeleton className="h-12 rounded-md" />
        <Skeleton className="h-12 rounded-md" />
      </div>
    </div>
  )
}
