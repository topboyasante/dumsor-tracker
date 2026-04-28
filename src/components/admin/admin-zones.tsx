import { useMemo, useState } from "react"
import { Loader2, Search } from "lucide-react"
import { sileo } from "sileo"

import { StatusBadge } from "@/components/zones/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { ApiError, useAdminZones, useSuppressZone } from "@/lib/api"
import type { AdminZoneItem } from "@/lib/api"

export function AdminZonesPanel({ adminKey }: { adminKey: string }) {
  const { data, isLoading, isError, error } = useAdminZones(adminKey)
  const [q, setQ] = useState("")

  const filtered = useMemo(() => {
    if (!data) return []
    const needle = q.trim().toLowerCase()
    if (!needle) return data
    return data.filter(
      (z) =>
        z.name.toLowerCase().includes(needle) ||
        z.region.toLowerCase().includes(needle)
    )
  }, [data, q])

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Couldn't load zones</AlertTitle>
        <AlertDescription>
          {error instanceof Error ? error.message : "Unknown error"}
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter by name or region..."
          className="pl-9"
        />
      </div>

      <p className="text-xs text-muted-foreground tabular-nums">
        {filtered.length} of {data?.length ?? 0} zones
      </p>

      <ul className="flex flex-col gap-2">
        {filtered.map((zone) => (
          <ZoneRow key={zone.id} zone={zone} adminKey={adminKey} />
        ))}
      </ul>
    </div>
  )
}

function ZoneRow({ zone, adminKey }: { zone: AdminZoneItem; adminKey: string }) {
  const suppress = useSuppressZone(adminKey)

  const onToggle = (next: boolean) => {
    suppress.mutate(
      { zoneId: zone.id, isSuppressed: next },
      {
        onSuccess: () => {
          sileo.success({
            title: next ? "Zone suppressed" : "Zone un-suppressed",
          })
        },
        onError: (err) => {
          sileo.error({
            title: "Couldn't update zone",
            description: messageOf(err),
          })
        },
      }
    )
  }

  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="truncate text-sm font-medium">{zone.name}</span>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{zone.region}</span>
          <span>·</span>
          <span className="tabular-nums">{zone.report_count} reports</span>
        </div>
        <div className="mt-1">
          <StatusBadge status={zone.status} />
        </div>
      </div>

      <label className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
        <span>Suppress</span>
        <Switch
          checked={zone.is_suppressed}
          onCheckedChange={onToggle}
          disabled={suppress.isPending}
        />
        {suppress.isPending && (
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
        )}
      </label>
    </li>
  )
}

function messageOf(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.detail && err.detail.length > 0) {
      return err.detail.map((d) => d.msg).join(", ")
    }
    return err.message
  }
  return err instanceof Error ? err.message : "Unknown error"
}
