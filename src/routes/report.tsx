import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { AlertCircle, Loader2, MapPin, Power, PowerOff, Target, X } from "lucide-react"
import { sileo } from "sileo"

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
import { ComicText } from "@/components/ui/comic-text"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { apiErrorMessage, useSubmitReport, useZone, useZonesPage } from "@/lib/api"
import type { ReportStatus } from "@/lib/api"
import { cn } from "@/lib/utils"

const NO_ZONE = "__none__"

const GHANA_BOUNDS = {
  latMin: 4.5,
  latMax: 11.2,
  lngMin: -3.3,
  lngMax: 1.2,
}

function isInGhana(lat: number, lng: number): boolean {
  return (
    lat >= GHANA_BOUNDS.latMin &&
    lat <= GHANA_BOUNDS.latMax &&
    lng >= GHANA_BOUNDS.lngMin &&
    lng <= GHANA_BOUNDS.lngMax
  )
}

function humanizeGeoError(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return "Location access is blocked. Enable it in your browser or system settings, then try again."
    case err.POSITION_UNAVAILABLE:
      return "Couldn't determine your location. Make sure location services are on."
    case err.TIMEOUT:
      return "Your device is taking too long to find your location. Step outside or check your signal, then try again."
    default:
      return err.message || "Couldn't get your location."
  }
}

type Coords = { lat: number; lng: number }

export function Report() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const defaultZoneId = params.get("zone") ?? undefined

  const zonesQuery = useZonesPage(1, 100)
  const submitReport = useSubmitReport()

  const [status, setStatus] = useState<ReportStatus | "">("")
  const [zoneId, setZoneId] = useState<string>(defaultZoneId ?? NO_ZONE)
  const [coords, setCoords] = useState<Coords | null>(null)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [geoLoading, setGeoLoading] = useState(false)
  const [conflictOpen, setConflictOpen] = useState(false)
  const [successStatus, setSuccessStatus] = useState<ReportStatus | null>(null)
  const [locationLoading, setLocationLoading] = useState(false)
  const outsideGhanaToastRef = useRef(false)

  const flagOutsideGhana = () => {
    if (outsideGhanaToastRef.current) return
    outsideGhanaToastRef.current = true
    sileo.error({
      title: "You're outside Ghana",
      description:
        "You can only contribute to the system from inside Ghana.",
    })
  }

  useEffect(() => {
    if (!("geolocation" in navigator) || !("permissions" in navigator)) return
    let cancelled = false

    navigator.permissions
      .query({ name: "geolocation" as PermissionName })
      .then((perm) => {
        if (cancelled || perm.state !== "granted") return
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            if (cancelled) return
            if (!isInGhana(pos.coords.latitude, pos.coords.longitude)) {
              flagOutsideGhana()
            }
          },
          () => {},
          { enableHighAccuracy: false, timeout: 5_000, maximumAge: 60_000 }
        )
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [])

  const stamp = useMemo(() => formatStamp(new Date()), [])

  const closeAndGoHome = () => navigate("/")

  const requestPosition = (): Promise<Coords> =>
    new Promise((resolve, reject) => {
      if (!("geolocation" in navigator)) {
        reject(new Error("Geolocation isn't supported on this device."))
        return
      }
      const onSuccess = (pos: GeolocationPosition) =>
        resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude })

      navigator.geolocation.getCurrentPosition(
        onSuccess,
        () => {
          navigator.geolocation.getCurrentPosition(
            onSuccess,
            (err) => reject(new Error(humanizeGeoError(err))),
            { enableHighAccuracy: false, timeout: 20_000, maximumAge: 60_000 }
          )
        },
        { enableHighAccuracy: true, timeout: 8_000, maximumAge: 30_000 }
      )
    })

  const useMyLocation = async () => {
    setGeoError(null)
    setGeoLoading(true)
    try {
      const next = await requestPosition()
      setCoords(next)
      if (!isInGhana(next.lat, next.lng)) {
        flagOutsideGhana()
      }
    } catch (err) {
      setGeoError(err instanceof Error ? err.message : "Couldn't get your location")
    } finally {
      setGeoLoading(false)
    }
  }

  const hasZone = zoneId !== NO_ZONE
  const hasCoords = coords !== null
  const canSubmit = status !== "" && (hasZone || hasCoords) && !submitReport.isPending

  const selectedZone = useMemo(
    () => (hasZone ? zonesQuery.data?.items.find((z) => z.id === zoneId) : undefined),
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

  const submit = (position: Coords | null) => {
    submitReport.mutate(
      {
        status: status as ReportStatus,
        zone_id: hasZone ? zoneId : null,
        lat: position?.lat ?? null,
        lng: position?.lng ?? null,
      },
      {
        onSuccess: () => {
          setSuccessStatus(status as ReportStatus)
          setTimeout(() => closeAndGoHome(), 1800)
        },
        onError: (err) => {
          sileo.error({
            title: "Couldn't post your update",
            description: apiErrorMessage(err),
          })
        },
      }
    )
  }

  const acquireAndSubmit = async () => {
    let position = coords
    if (hasZone && !position) {
      setLocationLoading(true)
      try {
        position = await requestPosition()
        setCoords(position)
        if (!isInGhana(position.lat, position.lng)) {
          flagOutsideGhana()
        }
      } catch (err) {
        sileo.error({
          title: "Location needed",
          description:
            err instanceof Error
              ? err.message
              : "We need your location to confirm this report.",
        })
        setLocationLoading(false)
        return
      }
      setLocationLoading(false)
    }
    submit(position)
  }

  const handleSubmit = () => {
    if (!status || (!hasZone && !hasCoords)) return
    if (conflict) {
      setConflictOpen(true)
      return
    }
    void acquireAndSubmit()
  }

  const confirmConflict = () => {
    setConflictOpen(false)
    void acquireAndSubmit()
  }

  return (
    <div className="relative flex min-h-svh flex-col bg-background">
      {successStatus && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-background">
          <ComicText fontSize={7}>
            {successStatus === "out" ? "DUM!" : "SOR!"}
          </ComicText>
          <p className="text-sm text-muted-foreground">
            {successStatus === "out" ? "Lights are out. Stay safe." : "Power is back!"}
          </p>
        </div>
      )}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        <header className="flex items-start justify-between gap-3 px-5 pb-5 pt-[calc(env(safe-area-inset-top)+4rem)] sm:px-6">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="font-serif text-3xl leading-9 tracking-tight text-foreground sm:text-[34px]">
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
            className={cn(
              "inline-flex size-11 shrink-0 items-center justify-center rounded-full border",
              "border-red-500/40 bg-red-500/5 text-red-600 transition-colors",
              "hover:bg-red-500/10 hover:text-red-700",
              "active:bg-red-500/15",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60",
              "dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20"
            )}
          >
            <X className="size-5" aria-hidden />
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-7 px-5 pb-6 sm:px-6">
          <Field label="Status">
            <ToggleGroup
              type="single"
              value={status}
              onValueChange={(v) => v && setStatus(v as ReportStatus)}
              className="grid w-full grid-cols-2 gap-2"
            >
              <ToggleGroupItem
                value="on"
                aria-label="Power on"
                className={cn(
                  "h-14 w-full gap-2 rounded-lg text-base font-medium",
                  "bg-linear-to-t from-emerald-100 to-emerald-50 text-emerald-700",
                  "border border-b-2 border-emerald-400/60 shadow-md shadow-emerald-900/10",
                  "ring-1 ring-inset ring-white/60",
                  "transition-[filter] duration-200 hover:brightness-95 active:brightness-90",
                  "data-[state=on]:from-emerald-600 data-[state=on]:to-emerald-500 data-[state=on]:text-white",
                  "data-[state=on]:border-zinc-950/40 data-[state=on]:ring-white/25 data-[state=on]:shadow-emerald-900/30",
                  "data-[state=on]:hover:brightness-110",
                  "dark:from-emerald-950/40 dark:to-emerald-950/20 dark:text-emerald-400 dark:border-emerald-800/50",
                  "dark:ring-white/5 dark:inset-shadow-2xs dark:inset-shadow-white/5 dark:border-x-0 dark:border-t-0",
                  "dark:data-[state=on]:from-emerald-500 dark:data-[state=on]:to-emerald-600 dark:data-[state=on]:text-white dark:data-[state=on]:border-zinc-950/50"
                )}
              >
                <Power className="size-5" aria-hidden />
                Power on
              </ToggleGroupItem>
              <ToggleGroupItem
                value="out"
                aria-label="Power out"
                className={cn(
                  "h-14 w-full gap-2 rounded-lg text-base font-medium",
                  "bg-linear-to-t from-red-100 to-red-50 text-red-700",
                  "border border-b-2 border-red-400/60 shadow-md shadow-red-900/10",
                  "ring-1 ring-inset ring-white/60",
                  "transition-[filter] duration-200 hover:brightness-95 active:brightness-90",
                  "data-[state=on]:from-red-600 data-[state=on]:to-red-500 data-[state=on]:text-white",
                  "data-[state=on]:border-zinc-950/40 data-[state=on]:ring-white/25 data-[state=on]:shadow-red-900/30",
                  "data-[state=on]:hover:brightness-110",
                  "dark:from-red-950/40 dark:to-red-950/20 dark:text-red-400 dark:border-red-800/50",
                  "dark:ring-white/5 dark:inset-shadow-2xs dark:inset-shadow-white/5 dark:border-x-0 dark:border-t-0",
                  "dark:data-[state=on]:from-red-500 dark:data-[state=on]:to-red-600 dark:data-[state=on]:text-white dark:data-[state=on]:border-zinc-950/50"
                )}
              >
                <PowerOff className="size-5" aria-hidden />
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
                <SelectItem value={NO_ZONE}>No zone, use my location instead</SelectItem>
                {zonesQuery.data?.items.map((zone) => (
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
                variant="secondary"
                size="lg"
                onClick={useMyLocation}
                disabled={geoLoading}
                className="w-full gap-2"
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
              {geoError && (
                <p className="mt-2 inline-flex items-start gap-1.5 text-xs text-destructive">
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  <span>{geoError}</span>
                </p>
              )}
            </Field>
          )}

          <Button
            type="button"
            size="lg"
            onClick={handleSubmit}
            disabled={!canSubmit || locationLoading}
            className="mt-2 w-full gap-2"
          >
            {(submitReport.isPending || locationLoading) && (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            )}
            Post my update
          </Button>
        </div>
      </div>

      <AlertDialog open={conflictOpen} onOpenChange={setConflictOpen}>
        <AlertDialogContent className="data-[size=default]:max-w-[calc(100%-1.5rem)] data-[size=default]:sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif text-2xl font-normal tracking-tight">
              {conflict?.direction === "on"
                ? "Hold on, others say there's light"
                : "Hold on, others say it's out"}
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
              variant="ghost"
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
