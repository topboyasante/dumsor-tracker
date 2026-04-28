import { Activity, AlertTriangle, Clock, FileText } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { useAdminOverview } from "@/lib/api"

export function AdminOverviewPanel({ adminKey }: { adminKey: string }) {
  const { data, isLoading, isError, error } = useAdminOverview(adminKey)

  if (isLoading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Couldn't load overview</AlertTitle>
        <AlertDescription>
          {error instanceof Error ? error.message : "Unknown error"}
        </AlertDescription>
      </Alert>
    )
  }

  if (!data) return null

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard
          icon={<FileText className="size-4" />}
          label="Reports today"
          value={data.reports_today.toLocaleString()}
        />
        <StatCard
          icon={<Activity className="size-4" />}
          label="Active zones"
          value={data.active_zones.toLocaleString()}
        />
        <StatCard
          icon={<AlertTriangle className="size-4" />}
          label="Confirmed out"
          value={data.confirmed_out_zones.toLocaleString()}
        />
        <StatCard
          icon={<Clock className="size-4" />}
          label="Avg outage duration"
          value={
            data.avg_outage_duration_min != null
              ? `${Math.round(data.avg_outage_duration_min)} min`
              : "—"
          }
        />
      </div>

      {data.most_active_zones.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">Most active zones</h2>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <tbody>
                {data.most_active_zones.map((row, i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    {Object.entries(row).map(([k, v]) => (
                      <td
                        key={k}
                        className="px-3 py-2 text-xs text-muted-foreground first:font-medium first:text-foreground"
                      >
                        {String(v)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/40 p-4">
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
    </div>
  )
}
