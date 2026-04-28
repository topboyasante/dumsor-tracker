import { MapPin } from "lucide-react"

import { cn } from "@/lib/utils"
import type { ZoneListItem, ZoneStatus } from "@/lib/api"

const SEVERITY: Record<
  ZoneStatus,
  { label: string; tone: string; dot: string; headline: string }
> = {
  confirmed_out: {
    label: "High dumsor area",
    tone: "text-red-700 dark:text-red-400",
    dot: "bg-red-500",
    headline: "text-red-700 dark:text-red-400",
  },
  conflicted: {
    label: "Mixed signals",
    tone: "text-orange-700 dark:text-orange-400",
    dot: "bg-orange-500",
    headline: "text-orange-700 dark:text-orange-400",
  },
  unconfirmed: {
    label: "Possible dumsor",
    tone: "text-amber-700 dark:text-amber-400",
    dot: "bg-amber-500",
    headline: "text-amber-800 dark:text-amber-400",
  },
  confirmed_on: {
    label: "Power restored",
    tone: "text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-500",
    headline: "text-emerald-700 dark:text-emerald-400",
  },
  unknown: {
    label: "No reports",
    tone: "text-muted-foreground",
    dot: "bg-muted-foreground",
    headline: "text-foreground",
  },
  scheduled_out: {
    label: "Scheduled outage",
    tone: "text-red-700 dark:text-red-400",
    dot: "bg-red-500",
    headline: "text-red-700 dark:text-red-400",
  },
}

const STATUS_BLURB: Record<ZoneStatus, string> = {
  confirmed_out: "Multiple reports of an active outage in this area.",
  conflicted: "Conflicting reports, community is still figuring it out.",
  unconfirmed: "One report received, awaiting confirmation.",
  confirmed_on: "Power has been restored according to the latest reports.",
  unknown: "No recent activity. Be the first to report.",
  scheduled_out: "ECG load management is in effect for this area.",
}

function formatRelative(iso: string | null): string {
  if (!iso) return "no reports yet"
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  if (diffSec < 60) return `${diffSec}s ago`
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} mins ago`
  if (diffSec < 86_400) return `${Math.floor(diffSec / 3600)}h ago`
  return `${Math.floor(diffSec / 86_400)}d ago`
}

type Props = {
  zone: ZoneListItem
  onSelect: (zone: ZoneListItem) => void
}

export function ZoneCard({ zone, onSelect }: Props) {
  const severity = SEVERITY[zone.status]
  const blurb = STATUS_BLURB[zone.status]

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(zone)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onSelect(zone)
        }
      }}
      className={cn(
        "group flex w-full cursor-pointer flex-col gap-4 rounded-xl border bg-muted/40 p-4",
        "transition-colors hover:border-foreground/20 hover:bg-muted/60",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      )}
    >
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <PingAvatar dotClass={severity.dot} />
          <span className="truncate text-xs font-black uppercase tracking-wider text-muted-foreground">
            {zone.name}
          </span>
        </div>
        <time className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
          {formatRelative(zone.last_report_at)}
        </time>
      </header>

      <div className="flex flex-col gap-1">
        <h3 className={cn("font-serif text-lg leading-tight tracking-tight", severity.headline)}>
          {zone.label}
        </h3>
        <p className="text-sm leading-snug text-muted-foreground">{blurb}</p>
      </div>

      <footer className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <MapPin className="size-3" aria-hidden />
          {zone.region}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide",
            severity.tone
          )}
        >
          <span className={cn("size-1.5 rounded-full", severity.dot)} aria-hidden />
          {severity.label}
        </span>
      </footer>
    </article>
  )
}

function PingAvatar({ dotClass }: { dotClass: string }) {
  return (
    <span
      className="relative inline-flex size-5 items-center justify-center rounded-full"
      aria-hidden
    >
      <span className={cn("absolute inset-0 rounded-full opacity-10", dotClass)} />
      <span className={cn("absolute inset-1 rounded-full opacity-25", dotClass)} />
      <span className={cn("size-1.5 rounded-full", dotClass)} />
    </span>
  )
}
