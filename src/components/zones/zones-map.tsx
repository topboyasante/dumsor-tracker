import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Circle, CircleMarker, MapContainer, TileLayer, useMap } from "react-leaflet"
import { LatLngBounds } from "leaflet"
import "leaflet/dist/leaflet.css"

import { ZoneDetailDialog } from "./zone-detail-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { useZones } from "@/lib/api"
import type { ZoneListItem, ZoneStatus } from "@/lib/api"
import { useGeolocation } from "@/lib/use-geolocation"
import { useResolvedTheme } from "@/lib/use-resolved-theme"

type ToneKey = "dum" | "sor" | "muted"

const STATUS_TONE: Record<ZoneStatus, ToneKey> = {
  confirmed_out: "dum",
  conflicted: "dum",
  confirmed_on: "sor",
  unconfirmed: "muted",
  unknown: "muted",
}


const TONE_STYLE: Record<ToneKey, { color: string; fillOpacity: number; weight: number }> = {
  dum: { color: "#F50000", fillOpacity: 1, weight: 0 },
  sor: { color: "#22C55E", fillOpacity: 1, weight: 0 },
  muted: { color: "#94A3B8", fillOpacity: 0.5, weight: 0 },
}

type LocatedZone = ZoneListItem & { lat: number; lng: number }

const ZONE_RADIUS_METERS = 2500
const SCOPE_RADIUS_METERS = 4000
const ACCRA_FALLBACK: [number, number] = [5.6037, -0.187]

const TILE_URL_LIGHT =
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
const TILE_URL_DARK =
  "https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png"

type Props = {
  flyTarget?: { lat: number; lng: number } | null
}

export function ZonesMap({ flyTarget }: Props = {}) {
  const navigate = useNavigate()
  const zonesQuery = useZones()
  const geo = useGeolocation()
  const theme = useResolvedTheme()
  const [selectedId, setSelectedId] = useState<string>()
  const [sheetOpen, setSheetOpen] = useState(false)

  const center: [number, number] =
    geo.status === "success" ? [geo.lat, geo.lng] : ACCRA_FALLBACK
  const bounds = useMemo(() => boundsAround(center, SCOPE_RADIUS_METERS), [center])

  const zones = useMemo(
    () =>
      (zonesQuery.data?.pages.flatMap((p) => p.items) ?? []).filter(hasCoords),
    [zonesQuery.data]
  )

  if (geo.status === "loading" || zonesQuery.isLoading) {
    return <Skeleton className="h-full w-full" />
  }

  if (zonesQuery.isError) {
    return (
      <div className="p-5">
        <Alert variant="destructive">
          <AlertTitle>Couldn't load map</AlertTitle>
          <AlertDescription>
            {zonesQuery.error instanceof Error ? zonesQuery.error.message : "Unknown error"}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <>
      <MapContainer
        center={center}
        bounds={bounds}
        maxZoom={18}
        zoomControl={false}
        attributionControl={false}
        className="h-full w-full"
      >
        <TileLayer
          key={theme}
          url={theme === "dark" ? TILE_URL_DARK : TILE_URL_LIGHT}
          subdomains={["a", "b", "c", "d"]}
          maxZoom={19}
        />
        <FitToBounds bounds={bounds} />
        {flyTarget && <FlyToZone lat={flyTarget.lat} lng={flyTarget.lng} />}
        {zones.map((zone) => (
          <ZoneCircle
            key={zone.id}
            zone={zone}
            onClick={() => {
              setSelectedId(zone.id)
              setSheetOpen(true)
            }}
          />
        ))}
        {geo.status === "success" && (
          <CircleMarker
            center={center}
            radius={6}
            pathOptions={{
              color: "#ffffff",
              fillColor: "#2563eb",
              fillOpacity: 1,
              weight: 2,
            }}
          />
        )}
      </MapContainer>

      <ZoneDetailDialog
        zoneId={selectedId}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onReport={(id) => {
          setSheetOpen(false)
          navigate(`/report?zone=${id}`)
        }}
      />
    </>
  )
}

function ZoneCircle({ zone, onClick }: { zone: LocatedZone; onClick: () => void }) {
  const tone = STATUS_TONE[zone.status]
  const style = TONE_STYLE[tone]

  return (
    <Circle
      center={[zone.lat, zone.lng]}
      radius={ZONE_RADIUS_METERS}
      pathOptions={{
        color: style.color,
        fillColor: style.color,
        fillOpacity: style.fillOpacity,
        weight: style.weight,
        className: "zone-circle-blend",
      }}
      eventHandlers={{ click: onClick }}
    />
  )
}

function FitToBounds({ bounds }: { bounds: LatLngBounds }) {
  const map = useMap()

  useMemo(() => {
    map.fitBounds(bounds, { padding: [10, 10] })
  }, [bounds, map])

  return null
}

function FlyToZone({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap()

  useEffect(() => {
    map.flyTo([lat, lng], 14, { duration: 0.8 })
  }, [lat, lng, map])

  return null
}


function hasCoords(zone: ZoneListItem): zone is LocatedZone {
  return typeof zone.lat === "number" && typeof zone.lng === "number"
}

function boundsAround(center: [number, number], radiusMeters: number): LatLngBounds {
  const latDelta = radiusMeters / 111_320
  const lngDelta = radiusMeters / (111_320 * Math.cos((center[0] * Math.PI) / 180))
  return new LatLngBounds(
    [center[0] - latDelta, center[1] - lngDelta],
    [center[0] + latDelta, center[1] + lngDelta]
  )
}
