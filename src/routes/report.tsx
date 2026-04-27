import { useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Loader2, MapPin, Power, PowerOff, Target, X } from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ApiError, useSubmitReport, useZone, useZones } from "@/lib/api"
import type { ReportStatus } from "@/lib/api"
import { cn } from "@/lib/utils"

const NO_ZONE = "__none__"

type Coords = { lat: number; lng: number }

export function Report() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const defaultZoneId = params.get("zone") ?? undefined

  const zonesQuery = useZones()
  const submitReport = useSubmitReport()

  const [status, setStatus] = useState<ReportStatus | "">("")
  const [zoneId, setZoneId] = useState<string>(defaultZoneId ?? NO_ZONE)
  const [coords, setCoords] = useState<Coords | null>(null)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [geoLoading, setGeoLoading] = useState(false)
  const [conflictOpen, setConflictOpen] = useState(false)

  const stamp = useMemo(() => formatStamp(new Date()), [])

  const closeAndGoHome = () => navigate("/")

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) {
      setGeoError("Geolocation is not supported on this device")
      return
    }
    setGeoError(null)
    setGeoLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setGeoLoading(false)
      },
      (err) => {
        setGeoError(err.message || "Couldn't get your location")
        setGeoLoading(false)
      },
      { enableHighAccuracy: true, timeout: 10_000 }
    )
  }

  const hasZone = zoneId !== NO_ZONE
  const hasCoords = coords !== null
  const canSubmit = status !== "" && (hasZone || hasCoords) && !submitReport.isPending

  const selectedZone = useMemo(
    () => (hasZone ? zonesQuery.data?.find((z) => z.id === zoneId) : undefined),
    [zonesQuery.data, hasZone, zoneId]
  )

  const zoneDetail = useZone(hasZone ? zoneId : undefined)

  const reportCounts = useMemo(() => {
    const counts = { on: 0, out: 0 }
    for (const entry of zoneDetail.data?.feed ?? []) {
      if (entry.status === "on") counts.on += entry.count
      else if (entry.status === "out") counts.out += entry.count
    }
    return counts
  }, [zoneDetail.data])

  const conflict = useMemo<
    | { direction: "on" | "out"; opposingCount: number }
    | null
  >(() => {
    if (!hasZone || status === "") return null
    if (status === "out" && reportCounts.on > reportCounts.out) {
      return { direction: "on", opposingCount: reportCounts.on }
    }
    if (status === "on" && reportCounts.out > reportCounts.on) {
      return { direction: "out", opposingCount: reportCounts.out }
    }
    return null
  }, [hasZone, status, reportCounts])

  const submit = () => {
    submitReport.mutate(
      {
        status: status as ReportStatus,
        zone_id: hasZone ? zoneId : null,
        lat: hasCoords ? coords!.lat : null,
        lng: hasCoords ? coords!.lng : null,
      },
      {
        onSuccess: (data) => {
          toast.success("Update posted", {
            description: `${data.zone.name} marked as ${data.zone.label.toLowerCase()}.`,
          })
          closeAndGoHome()
        },
        onError: (err) => {
          const msg =
            err instanceof ApiError && err.detail?.[0]?.msg
              ? err.detail[0].msg
              : err instanceof Error
                ? err.message
                : "Something went wrong"
          toast.error("Couldn't post your update", { description: msg })
        },
      }
    )
  }

  const handleSubmit = () => {
    if (!status || (!hasZone && !hasCoords)) return
    if (conflict) {
      setConflictOpen(true)
      return
    }
    submit()
  }

  const confirmConflict = () => {
    setConflictOpen(false)
    submit()
  }

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        <header className="flex items-start justify-between gap-3 px-6 pt-12 pb-5">
          <div className="flex flex-col gap-1">
            <h1 className="font-serif text-[34px] leading-9 tracking-tight text-foreground">
              Record your update
            </h1>
            <p className="text-sm font-medium text-brand">
              {stamp.date} <span className="mx-1.5 text-foreground/40">●</span> {stamp.time}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAndGoHome}
            aria-label="Close"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-foreground/60 transition-colors hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <X className="size-4" aria-hidden />
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-7 px-6 pb-6">
          <Field label="Status">
            <ToggleGroup
              type="single"
              value={status}
              onValueChange={(v) => v && setStatus(v as ReportStatus)}
              className="grid grid-cols-2 gap-2"
            >
              <ToggleGroupItem
                value="on"
                aria-label="Power on"
                className={cn(
                  "h-12 gap-2 rounded-lg border data-[state=on]:border-emerald-500/60 data-[state=on]:bg-emerald-500/10 data-[state=on]:text-emerald-700 dark:data-[state=on]:text-emerald-400"
                )}
              >
                <Power className="size-4" aria-hidden />
                Power on
              </ToggleGroupItem>
              <ToggleGroupItem
                value="out"
                aria-label="Power out"
                className={cn(
                  "h-12 gap-2 rounded-lg border data-[state=on]:border-red-500/60 data-[state=on]:bg-red-500/10 data-[state=on]:text-red-700 dark:data-[state=on]:text-red-400"
                )}
              >
                <PowerOff className="size-4" aria-hidden />
                Power out
              </ToggleGroupItem>
            </ToggleGroup>
          </Field>

          <Field label="Zone">
            <Select value={zoneId} onValueChange={setZoneId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pick a zone" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_ZONE}>No zone — use my location instead</SelectItem>
                {zonesQuery.data?.map((zone) => (
                  <SelectItem key={zone.id} value={zone.id}>
                    {zone.name}{" "}
                    <span className="text-muted-foreground">· {zone.region}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          {!hasZone && (
            <Field label="Location">
              <Button
                type="button"
                variant="outline"
                onClick={useMyLocation}
                disabled={geoLoading}
                className="w-full justify-start gap-2"
              >
                {geoLoading ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Target className="size-4" aria-hidden />
                )}
                {coords ? "Update location" : "Use my current location"}
              </Button>
              {coords && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                  <MapPin className="size-3" aria-hidden />
                  {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                </p>
              )}
              {geoError && <p className="mt-2 text-xs text-destructive">{geoError}</p>}
            </Field>
          )}
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit}
          className={cn(
            "flex w-full items-center justify-center gap-2 border-t border-border py-5 font-serif text-base tracking-[0.18em] uppercase",
            "bg-gradient-to-b from-muted/40 to-muted text-foreground transition-opacity",
            "hover:from-muted/60 hover:to-muted/90",
            "disabled:cursor-not-allowed disabled:opacity-50"
          )}
        >
          {submitReport.isPending && (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          )}
          Post my update
        </button>
      </div>

      <AlertDialog open={conflictOpen} onOpenChange={setConflictOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif text-2xl font-normal tracking-tight">
              {conflict?.direction === "on"
                ? "Hold on — others say there's light"
                : "Hold on — others say it's out"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {conflict ? (
                <>
                  <span className="font-medium text-foreground">
                    {conflict.opposingCount}{" "}
                    {conflict.opposingCount === 1 ? "person says" : "people say"}
                  </span>{" "}
                  the lights are{" "}
                  <span
                    className={cn(
                      "font-medium",
                      conflict.direction === "on"
                        ? "text-emerald-600 dark:text-emerald-500"
                        : "text-red-600 dark:text-red-500"
                    )}
                  >
                    {conflict.direction === "on" ? "on" : "off"}
                  </span>{" "}
                  in {selectedZone?.name ?? "this zone"}. Are you sure they're really{" "}
                  {status === "out" ? "off" : "on"}?
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Never mind</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmConflict}
              className={cn(
                "text-white",
                status === "out"
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-emerald-600 hover:bg-emerald-700"
              )}
            >
              {status === "out" ? "Yes, lights are off" : "Yes, lights are on"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <span className="h-px w-12 bg-border" aria-hidden />
      </div>
      <div>{children}</div>
    </div>
  )
}

function formatStamp(d: Date): { date: string; time: string } {
  const day = d.getDate()
  const month = d.toLocaleString(undefined, { month: "long" })
  const year = d.getFullYear()
  const hours24 = d.getHours()
  const hours12 = ((hours24 + 11) % 12) + 1
  const minutes = String(d.getMinutes()).padStart(2, "0")
  const meridiem = hours24 < 12 ? "am" : "pm"
  return {
    date: `${day}${ordinal(day)} ${month}, ${year}`,
    time: `${hours12}:${minutes}${meridiem}`,
  }
}

function ordinal(n: number): string {
  const v = n % 100
  if (v >= 11 && v <= 13) return "th"
  switch (n % 10) {
    case 1:
      return "st"
    case 2:
      return "nd"
    case 3:
      return "rd"
    default:
      return "th"
  }
}

export default Report
