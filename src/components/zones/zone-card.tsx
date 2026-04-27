import { ChevronRight, Clock, MapPin } from "lucide-react"

import { StatusBadge } from "./status-badge"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { ZoneListItem } from "@/lib/api"

function formatRelative(iso: string | null): string {
  if (!iso) return "No reports yet"
  const then = new Date(iso).getTime()
  const diffSec = Math.max(0, Math.floor((Date.now() - then) / 1000))
  if (diffSec < 60) return `${diffSec}s ago`
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86_400) return `${Math.floor(diffSec / 3600)}h ago`
  return `${Math.floor(diffSec / 86_400)}d ago`
}

type Props = {
  zone: ZoneListItem
  onSelect: (zone: ZoneListItem) => void
}

export function ZoneCard({ zone, onSelect }: Props) {
  return (
    <Card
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
        "group cursor-pointer gap-2 p-4 transition-all",
        "hover:border-foreground/20 hover:shadow-sm",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium leading-tight">{zone.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
            <MapPin className="size-3 shrink-0" aria-hidden />
            {zone.region}
          </p>
        </div>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <StatusBadge status={zone.status} label={zone.label} />
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="size-3" aria-hidden />
          {formatRelative(zone.last_report_at)}
        </span>
      </div>
    </Card>
  )
}
