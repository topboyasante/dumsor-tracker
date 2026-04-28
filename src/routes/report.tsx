import { useEffect, useMemo, useRef, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { AlertCircle, Loader2, MapPin, Power, PowerOff, Target, X } from "lucide-react"
import { sileo } from "sileo"

import { Button } from "@/components/ui/button"
import { ComicText } from "@/components/ui/comic-text"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { apiErrorMessage, useSubmitReport } from "@/lib/api"
import type { ReportStatus } from "@/lib/api"
import { cn } from "@/lib/utils"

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

function isIOS(): boolean {
  if (typeof navigator === "undefined") return false
  const ua = navigator.userAgent
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (ua.includes("Mac") && "ontouchend" in document)
  )
}

function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false
  return /Instagram|FBAN|FBAV|FB_IAB|Line\/|Twitter|TikTok|LinkedInApp|Snapchat|MicroMessenger/.test(
    navigator.userAgent
  )
}

function permissionDeniedMessage(): string {
  if (isInAppBrowser()) {
    return "Your in-app browser is blocking location access. Tap the menu (⋯) and choose \"Open in Browser\" or \"Open in Safari\", then try again."
  }
  if (isIOS()) {
    return "Location is blocked for this site. Open iPhone Settings → Safari → Location → Allow, then return and try again."
  }
  return "Location access is blocked. Enable it in your browser or system settings, then try again."
}

function humanizeGeoError(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return permissionDeniedMessage()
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
  const submitReport = useSubmitReport()

  const [status, setStatus] = useState<ReportStatus | "">("")
  const [coords, setCoords] = useState<Coords | null>(null)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [geoLoading, setGeoLoading] = useState(false)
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
            const next = { lat: pos.coords.latitude, lng: pos.coords.longitude }
            setCoords(next)
            if (!isInGhana(next.lat, next.lng)) {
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

  const hasCoords = coords !== null
  const canSubmit = status !== "" && hasCoords && !submitReport.isPending

  const submit = (position: Coords) => {
    submitReport.mutate(
      {
        status: status as ReportStatus,
        lat: position.lat,
        lng: position.lng,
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
    if (!position) {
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
    if (!status) return
    void acquireAndSubmit()
  }

  return (
    <div className="relative flex min-h-svh flex-col bg-background">
      {successStatus && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-background px-6">
          <ComicText fontSize={7}>
            {successStatus === "out" ? "DUM!" : "SOR!"}
          </ComicText>
          <div className="flex max-w-xs flex-col items-center gap-2 text-center">
            <p className="text-sm text-muted-foreground">
              {successStatus === "out" ? "Lights are out. Stay safe." : "Power is back!"}
            </p>
            <p className="text-xs text-muted-foreground/80">
              {successStatus === "out"
                ? "Please come back and update once power returns — that's how the map stays accurate."
                : "Please come back and update if the lights go off again — that's how the map stays accurate."}
            </p>
          </div>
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
            <p className="mt-2 text-xs text-muted-foreground">
              We use your location to figure out which zone you're in. Reports must come from inside the zone you're updating.
            </p>
          </Field>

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
          <p className="text-center text-xs text-muted-foreground">
            We ensure accuracy using multiple agreeing posts.{" "}
            <Link
              to="/about"
              className="font-medium text-brand underline-offset-4 hover:underline"
            >
              Learn more
            </Link>
          </p>
        </div>
      </div>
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
