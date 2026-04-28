import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { ZoneStatus } from "@/lib/api"

const STATUS_LABEL: Record<ZoneStatus, string> = {
  unknown: "Unknown",
  unconfirmed: "Unconfirmed",
  confirmed_out: "Power out",
  confirmed_on: "Power on",
  conflicted: "Conflicting reports",
  scheduled_out: "Scheduled outage",
}

const STATUS_STYLES: Record<ZoneStatus, string> = {
  confirmed_on:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 [&>span]:bg-emerald-500",
  confirmed_out:
    "bg-red-500/10 text-red-700 dark:text-red-400 [&>span]:bg-red-500",
  unconfirmed:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400 [&>span]:bg-amber-500",
  conflicted:
    "bg-orange-500/10 text-orange-700 dark:text-orange-400 [&>span]:bg-orange-500",
  unknown:
    "bg-muted text-muted-foreground [&>span]:bg-muted-foreground",
  scheduled_out:
    "bg-red-500/10 text-red-700 dark:text-red-400 [&>span]:bg-red-500",
}

type Props = {
  status: ZoneStatus
  label?: string
  className?: string
}

export function StatusBadge({ status, label, className }: Props) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "border-transparent gap-1.5 px-2 py-0.5 text-xs font-medium",
        STATUS_STYLES[status],
        className
      )}
    >
      <span className="size-1.5 rounded-full" aria-hidden />
      {label ?? STATUS_LABEL[status]}
    </Badge>
  )
}
