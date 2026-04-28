import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { CircleMarker, MapContainer, TileLayer, useMap } from "react-leaflet"
import L, { LatLngBounds } from "leaflet"
import "leaflet.heat"
import "leaflet/dist/leaflet.css"

import { ZoneDetailDialog } from "./zone-detail-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { useAllZones } from "@/lib/api"
import type { ZoneListItem, ZoneStatus } from "@/lib/api"
import { useGeolocation } from "@/lib/use-geolocation"
import { useResolvedTheme } from "@/lib/use-resolved-theme"

type ToneKey = "dum" | "sor" | "muted"

const STATUS_TONE: Record<ZoneStatus, ToneKey> = {
  confirmed_out: "dum",
  scheduled_out: "dum",
  conflicted: "dum",
  confirmed_on: "sor",
  unconfirmed: "muted",
  unknown: "muted",
}

const STATUS_WEIGHT: Record<ZoneStatus, number> = {
  confirmed_out: 1,
  conflicted: 0.85,
  scheduled_out: 0.7,
  confirmed_on: 1,
  unconfirmed: 0.6,
  unknown: 0.5,
}

const TONE_DOT_COLOR: Record<ToneKey, string> = {
  dum: "#7f1d1d",
  sor: "#166534",
  muted: "#475569",
}

const TONE_DOT_FILL: Record<ToneKey, string> = {
  dum: "#f87171",
  sor: "#4ade80",
  muted: "#94a3b8",
}

type Gradient = Record<number, string>

const GRADIENTS_LIGHT: Record<ToneKey, Gradient> = {
  dum: { 0.2: "#dc2626", 0.5: "#991b1b", 0.8: "#7f1d1d", 1.0: "#450a0a" },
  sor: { 0.2: "#16a34a", 0.5: "#15803d", 0.8: "#166534", 1.0: "#052e16" },
  muted: { 0.2: "#64748b", 0.5: "#475569", 0.8: "#334155", 1.0: "#0f172a" },
}

const GRADIENTS_DARK: Record<ToneKey, Gradient> = {
  dum: { 0.2: "#450a0a", 0.5: "#7f1d1d", 0.8: "#991b1b", 1.0: "#b91c1c" },
  sor: { 0.2: "#052e16", 0.5: "#14532d", 0.8: "#166534", 1.0: "#15803d" },
  muted: { 0.2: "#0f172a", 0.5: "#1e293b", 0.8: "#334155", 1.0: "#475569" },
}

const TONE_LAYER_ORDER: ToneKey[] = ["muted", "sor", "dum"]

type LocatedZone = ZoneListItem & { lat: number; lng: number }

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
  const zonesQuery = useAllZones()
  const geo = useGeolocation()
  const theme = useResolvedTheme()
  const [selectedId, setSelectedId] = useState<string>()
  const [sheetOpen, setSheetOpen] = useState(false)

  const center: [number, number] =
    geo.status === "success" ? [geo.lat, geo.lng] : ACCRA_FALLBACK
  const bounds = useMemo(() => boundsAround(center, SCOPE_RADIUS_METERS), [center])

  const zones = useMemo(() => {
    const items = (zonesQuery.data?.pages.flatMap((p) => p.items) ?? []).filter(hasCoords)
    const byId = new Map<string, LocatedZone>()
    for (const z of items) byId.set(z.id, z)
    return Array.from(byId.values())
  }, [zonesQuery.data])

  const heatByTone = useMemo(() => {
    const groups: Record<ToneKey, [number, number, number][]> = { dum: [], sor: [], muted: [] }
    for (const zone of zones) {
      const tone = STATUS_TONE[zone.status]
      groups[tone].push([zone.lat, zone.lng, STATUS_WEIGHT[zone.status]])
    }
    return groups
  }, [zones])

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
        {TONE_LAYER_ORDER.map((tone) => (
          <HeatLayer key={tone} tone={tone} points={heatByTone[tone]} />
        ))}
        {zones.map((zone) => {
          const tone = STATUS_TONE[zone.status]
          return (
            <CircleMarker
              key={zone.id}
              center={[zone.lat, zone.lng]}
              radius={8}
              pathOptions={{
                color: TONE_DOT_COLOR[tone],
                fillColor: TONE_DOT_FILL[tone],
                fillOpacity: 0.95,
                weight: 2,
              }}
              eventHandlers={{
                click: () => {
                  setSelectedId(zone.id)
                  setSheetOpen(true)
                },
              }}
            />
          )
        })}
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
        onReport={() => {
          setSheetOpen(false)
          navigate("/report")
        }}
      />
    </>
  )
}

function HeatLayer({ tone, points }: { tone: ToneKey; points: [number, number, number][] }) {
  const map = useMap()
  const theme = useResolvedTheme()

  useEffect(() => {
    if (points.length === 0) return
    const gradient = theme === "dark" ? GRADIENTS_DARK[tone] : GRADIENTS_LIGHT[tone]
    const layer = L.heatLayer(points, {
      radius: 50,
      blur: 32,
      maxZoom: 15,
      minOpacity: 0.3,
      gradient,
    }).addTo(map)
    const canvas = (layer as unknown as { _canvas?: HTMLCanvasElement })._canvas
    if (canvas) canvas.style.pointerEvents = "none"
    return () => {
      map.removeLayer(layer)
    }
  }, [map, points, tone, theme])

  return null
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
