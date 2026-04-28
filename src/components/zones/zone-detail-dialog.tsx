import { Activity, CalendarClock, CalendarDays, Clock, MapPin, Plus, Power, Timer, TrendingUp } from "lucide-react"
import { AnimatePresence } from "motion/react"

import { StatusBadge } from "./status-badge"
import { AnimatedListItem } from "@/components/ui/animated-list"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { findActiveWindow, formatGhanaClock, formatGhanaDate } from "@/lib/format-time"
import { useZone } from "@/lib/api"
import type { ETAResult, FeedEntry, ZoneScheduleItem, ZoneStatus } from "@/lib/api"

type Props = {
  zoneId: string | undefined
  open: boolean
  onOpenChange: (open: boolean) => void
  onReport?: (zoneId: string) => void
}

export function ZoneDetailDialog({ zoneId, open, onOpenChange, onReport }: Props) {
  const { data, isLoading, isError, error } = useZone(open ? zoneId : undefined)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85svh] overflow-x-hidden overflow-y-auto p-0 sm:max-w-lg">
        {isLoading ? (
          <DetailSkeleton />
        ) : isError ? (
          <div className="p-6">
            <Alert variant="destructive">
              <AlertTitle>Couldn't load zone</AlertTitle>
              <AlertDescription>
                {error instanceof Error ? error.message : "Unknown error"}
              </AlertDescription>
            </Alert>
          </div>
        ) : data ? (
          <>
            <DialogHeader className="gap-2 px-5 sm:px-6 pt-6 pb-3">
              <div className="pr-12">
                <DialogTitle className="text-xl leading-tight">{data.name}</DialogTitle>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={data.status} label={data.label} />
                <DialogDescription className="flex items-center gap-1.5">
                  <MapPin className="size-3.5" aria-hidden />
                  {data.region}
                </DialogDescription>
              </div>
            </DialogHeader>

            <Separator />

            <div className="flex flex-col gap-6 px-5 sm:px-6 py-5">
              {data.status === "scheduled_out" && (
                <ScheduledOutageBanner schedules={data.upcoming_schedules} />
              )}

              <Stats
                status={data.status}
                lastReportAt={data.last_report_at}
                outageStartedAt={data.outage_started_at}
                feed={data.feed}
              />

              {data.status !== "scheduled_out" && (
                data.eta ? (
                  <ETACard eta={data.eta} />
                ) : isActiveOutage(data.status, data.outage_started_at) ? (
                  <ETAEmpty />
                ) : null
              )}

              {data.upcoming_schedules.length > 0 && (
                <ScheduleTimetable schedules={data.upcoming_schedules} />
              )}

              <FeedSection feed={data.feed} />
            </div>

            {onReport && (
              <DialogFooter className="px-5 pb-6 sm:px-6">
                <Button
                  onClick={() => onReport(data.id)}
                  className="w-full gap-1.5 whitespace-normal sm:w-auto"
                >
                  <Plus className="size-4" aria-hidden />
                  Report this zone
                </Button>
              </DialogFooter>
            )}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function Stats({
  status,
  lastReportAt,
  outageStartedAt,
  feed,
}: {
  status: ZoneStatus
  lastReportAt: string | null
  outageStartedAt: string | null
  feed: FeedEntry[]
}) {
  const isOn = status === "confirmed_on"
  const isScheduled = status === "scheduled_out"
  const lightsOnSince = isOn ? mostRecentOnReport(feed) : null

  return (
    <div className={cn("grid gap-3", isScheduled ? "grid-cols-1" : "grid-cols-2")}>
      <StatTile
        icon={<Clock className="size-3.5" />}
        label="Last report"
        value={lastReportAt ? formatTime(lastReportAt) : "—"}
      />
      {isScheduled ? null : isOn ? (
        <StatTile
          icon={<Power className="size-3.5" />}
          label="Lights on since"
          value={lightsOnSince ? formatTime(lightsOnSince) : "—"}
        />
      ) : (
        <StatTile
          icon={<Activity className="size-3.5" />}
          label="Outage started"
          value={outageStartedAt ? formatTime(outageStartedAt) : "—"}
        />
      )}
    </div>
  )
}

function mostRecentOnReport(feed: FeedEntry[]): string | null {
  let latest: string | null = null
  for (const entry of feed) {
    if (entry.status.toLowerCase() !== "on") continue
    if (!latest || new Date(entry.last_seen).getTime() > new Date(latest).getTime()) {
      latest = entry.last_seen
    }
  }
  return latest
}

function StatTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-muted/50 p-3">
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  )
}

function ETACard({ eta }: { eta: ETAResult }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-muted/50 p-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-1.5 text-sm font-medium">
          <Timer className="size-4 text-muted-foreground" aria-hidden />
          Estimated power on
        </h4>
        <span className="text-xs text-muted-foreground">
          based on {eta.based_on_outages} outage{eta.based_on_outages === 1 ? "" : "s"}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-2xl font-semibold tabular-nums">
          {formatDuration(eta.remaining_min)}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          ~{formatClock(eta.estimated_on_at)}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">{eta.label}</p>
      <p className="text-xs text-muted-foreground tabular-nums">
        {eta.elapsed_min}m elapsed · avg {eta.average_duration_min}m
      </p>
    </div>
  )
}

function isActiveOutage(status: ZoneStatus, outageStartedAt: string | null): boolean {
  if (!outageStartedAt) return false
  return status === "confirmed_out" || status === "conflicted"
}

function ETAEmpty() {
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-muted/50 p-4">
      <h4 className="flex items-center gap-1.5 text-sm font-medium">
        <Timer className="size-4 text-muted-foreground" aria-hidden />
        No estimate yet
      </h4>
      <p className="text-xs leading-relaxed text-muted-foreground">
        We need at least one completed outage to estimate when power usually returns. We'll show a projection here once this outage closes.
      </p>
    </div>
  )
}

function formatDuration(minutes: number): string {
  if (minutes <= 0) return "Any moment"
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

function formatClock(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const time = d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
  if (isSameDay(d, now)) return time
  if (isSameDay(d, addDays(now, 1))) return `${time} tomorrow`
  return `${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })}, ${time}`
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d)
  next.setDate(d.getDate() + days)
  return next
}

function feedTone(status: string): { label: string; count: string } {
  const s = status.toLowerCase()
  if (s === "on" || s === "confirmed_on") {
    return {
      label: "text-emerald-700 dark:text-emerald-400",
      count: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    }
  }
  if (s === "out" || s === "confirmed_out" || s === "conflicted") {
    return {
      label: "text-red-700 dark:text-red-400",
      count: "bg-red-500/10 text-red-700 dark:text-red-400",
    }
  }
  return {
    label: "text-foreground",
    count: "bg-muted text-foreground",
  }
}

function FeedSection({ feed }: { feed: FeedEntry[] }) {
  return (
    <div className="flex flex-col gap-3">
      <h4 className="flex items-center gap-1.5 text-sm font-medium">
        <TrendingUp className="size-4 text-muted-foreground" aria-hidden />
        Recent activity
      </h4>
      {feed.length === 0 ? (
        <p className="text-sm text-muted-foreground">No reports in this window.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          <AnimatePresence>
            {feed.map((entry, i) => {
              const tone = feedTone(entry.status)
              return (
                <AnimatedListItem
                  key={`${entry.status}-${entry.last_seen}-${i}`}
                  delay={i * 0.06}
                >
                  <li className="flex items-center justify-between gap-3 rounded-md bg-muted/50 px-3 py-2 text-sm">
                    <div className="flex min-w-0 flex-col">
                      <span className={cn("truncate font-medium", tone.label)}>{entry.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatTime(entry.last_seen)}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
                        tone.count
                      )}
                    >
                      {entry.count}
                    </span>
                  </li>
                </AnimatedListItem>
              )
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  )
}

function ScheduledOutageBanner({ schedules }: { schedules: ZoneScheduleItem[] }) {
  const active = findActiveWindow(schedules)

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-4 text-red-900 dark:text-red-300">
      <h4 className="flex items-center gap-1.5 text-sm font-medium">
        <CalendarClock className="size-4" aria-hidden />
        Scheduled outage in progress
      </h4>
      {active ? (
        <p className="text-xs leading-relaxed">
          Power expected to return by{" "}
          <span className="font-semibold tabular-nums">
            {formatGhanaClock(active.end_at)}
          </span>
          .
        </p>
      ) : (
        <p className="text-xs leading-relaxed">
          ECG load management is in effect for this area.
        </p>
      )}
    </div>
  )
}

function ScheduleTimetable({ schedules }: { schedules: ZoneScheduleItem[] }) {
  return (
    <div className="flex flex-col gap-3">
      <h4 className="flex items-center gap-1.5 text-sm font-medium">
        <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
        Scheduled outage windows for this area
      </h4>
      <ul className="flex flex-col gap-2">
        {schedules.map((s) => (
          <li
            key={s.id}
            className="flex flex-col gap-1 rounded-md bg-muted/50 px-3 py-2.5 text-sm"
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-medium tabular-nums">
                {formatGhanaDate(s.start_at)}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {formatGhanaClock(s.start_at)} – {formatGhanaClock(s.end_at)}
              </span>
            </div>
            {s.reason && (
              <p className="text-xs text-muted-foreground">{s.reason}</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
      <Skeleton className="h-32" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
    </div>
  )
}

function formatTime(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}