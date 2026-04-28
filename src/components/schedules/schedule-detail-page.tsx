import { Link, useNavigate, useParams } from "react-router-dom"
import {
  ArrowLeft,
  CalendarClock,
  ChevronRight,
  HelpCircle,
  MapPin,
} from "lucide-react"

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

  const matched = data?.matched_zones.filter((z) => z.zone_id) ?? []
  const unmatched = data?.matched_zones.filter((z) => !z.zone_id) ?? []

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

            <MatchedZones
              zones={matched}
              onSelect={(zoneId) => navigate(`/?zone=${zoneId}`)}
            />

            {unmatched.length > 0 && <UnmatchedZones zones={unmatched} />}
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

function MatchedZones({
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
          No zones in this schedule have been matched to the system yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {zones.map((zone) => (
            <li key={zone.zone_id ?? zone.raw_name}>
              <button
                type="button"
                onClick={() => zone.zone_id && onSelect(zone.zone_id)}
                className={cn(
                  "group flex w-full items-center justify-between gap-3 rounded-md bg-muted/40 px-3 py-2.5 text-left text-sm",
                  "transition-colors hover:bg-muted/70",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                )}
              >
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-medium text-foreground">
                    {zone.zone_name}
                  </span>
                  {zone.zone_name !== zone.raw_name && (
                    <span className="truncate text-xs text-muted-foreground">
                      from "{zone.raw_name}"
                    </span>
                  )}
                </div>
                <ChevronRight
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function UnmatchedZones({ zones }: { zones: ScheduleZoneResult[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
        <HelpCircle className="size-4" aria-hidden />
        Not in the system yet
        <span className="ml-1 text-xs font-normal tabular-nums">
          ({zones.length})
        </span>
      </h2>
      <ul className="flex flex-wrap gap-1.5">
        {zones.map((zone) => (
          <li
            key={zone.raw_name}
            className="rounded-full border border-dashed border-border bg-muted/20 px-2.5 py-1 text-xs text-muted-foreground"
          >
            {zone.raw_name}
          </li>
        ))}
      </ul>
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
