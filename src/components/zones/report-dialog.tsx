import { useState } from "react"
import { Loader2, MapPin, Power, PowerOff, Target } from "lucide-react"
import { toast } from "sonner"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Separator } from "@/components/ui/separator"
import { ApiError, useSubmitReport, useZones } from "@/lib/api"
import type { ReportStatus } from "@/lib/api"
import { cn } from "@/lib/utils"

const NO_ZONE = "__none__"

type Coords = { lat: number; lng: number }

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultZoneId?: string
}

export function ReportDialog({ open, onOpenChange, defaultZoneId }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Report power status</DialogTitle>
          <DialogDescription>
            Help others know what's happening in your area.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <ReportForm
            defaultZoneId={defaultZoneId}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function ReportForm({
  defaultZoneId,
  onClose,
}: {
  defaultZoneId?: string
  onClose: () => void
}) {
  const zonesQuery = useZones()
  const submitReport = useSubmitReport()

  const [status, setStatus] = useState<ReportStatus | "">("")
  const [zoneId, setZoneId] = useState<string>(defaultZoneId ?? NO_ZONE)
  const [coords, setCoords] = useState<Coords | null>(null)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [geoLoading, setGeoLoading] = useState(false)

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

  const handleSubmit = () => {
    if (!status || (!hasZone && !hasCoords)) return

    submitReport.mutate(
      {
        status,
        zone_id: hasZone ? zoneId : null,
        lat: hasCoords ? coords!.lat : null,
        lng: hasCoords ? coords!.lng : null,
      },
      {
        onSuccess: (data) => {
          toast.success("Report submitted", {
            description: `${data.zone.name} marked as ${data.zone.label.toLowerCase()}.`,
          })
          onClose()
        },
        onError: (err) => {
          const msg =
            err instanceof ApiError && err.detail?.[0]?.msg
              ? err.detail[0].msg
              : err instanceof Error
                ? err.message
                : "Something went wrong"
          toast.error("Couldn't submit report", { description: msg })
        },
      }
    )
  }

  return (
    <>
      <div className="flex flex-col gap-5 py-2">
        <div className="flex flex-col gap-2">
          <Label>What's the current status?</Label>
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
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="report-zone">Zone</Label>
          <Select value={zoneId} onValueChange={setZoneId}>
            <SelectTrigger id="report-zone" className="w-full">
              <SelectValue placeholder="Select a zone" />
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
        </div>

        {!hasZone && (
          <>
            <div className="flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs text-muted-foreground">or</span>
              <Separator className="flex-1" />
            </div>

            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={useMyLocation}
                disabled={geoLoading}
                className="justify-start gap-2"
              >
                {geoLoading ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Target className="size-4" aria-hidden />
                )}
                {coords ? "Update location" : "Use my current location"}
              </Button>
              {coords && (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                  <MapPin className="size-3" aria-hidden />
                  {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                </p>
              )}
              {geoError && <p className="text-xs text-destructive">{geoError}</p>}
            </div>
          </>
        )}
      </div>

      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={!canSubmit}>
          {submitReport.isPending && (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          )}
          Submit report
        </Button>
      </DialogFooter>
    </>
  )
}
