import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, CalendarClock, ChevronRight, MapPin } from "lucide-react"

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

  const zones = data?.matched_zones ?? []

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
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-1.5 text-sm font-medium">
        <MapPin className="size-4 text-muted-foreground" aria-hidden />
        Affected zones
        <span className="ml-1 text-xs font-normal text-muted-foreground tabular-nums">
          ({zones.length})
        </span>
      </h2>

      {zones.length === 0 ? (
        <p className="rounded-md bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
          No zones in this schedule yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {zones.map((zone) => {
            const inSystem = !!zone.zone_id
            const label = zone.zone_name ?? zone.raw_name
            return (
              <li key={zone.zone_id ?? zone.raw_name}>
                <button
                  type="button"
                  disabled={!inSystem}
                  onClick={() => inSystem && onSelect(zone.zone_id!)}
                  className={cn(
                    "group flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors",
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    inSystem
                      ? "bg-green-500/10 hover:bg-green-500/15"
                      : "cursor-default bg-muted/40"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        inSystem ? "bg-green-500" : "bg-slate-400"
                      )}
                      aria-hidden
                    />
                    <div className="flex min-w-0 flex-col">
                      <span
                        className={cn(
                          "truncate font-medium",
                          inSystem ? "text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {label}
                      </span>
                      {inSystem && zone.zone_name !== zone.raw_name && (
                        <span className="truncate text-xs text-muted-foreground">
                          from "{zone.raw_name}"
                        </span>
                      )}
                    </div>
                  </div>
                  {inSystem && (
                    <ChevronRight
                      className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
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
