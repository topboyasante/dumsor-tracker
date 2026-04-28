import { useMemo, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { BottomNav } from "@/components/zones/bottom-nav"
import { ZonesMap } from "@/components/zones/zones-map"
import { useAllZones } from "@/lib/api"
import type { ZoneListItem, ZoneStatus } from "@/lib/api"

type LocatedZone = ZoneListItem & { lat: number; lng: number }

const STATUS_ORDER: Record<ZoneStatus, number> = {
  confirmed_out: 0,
  scheduled_out: 0,
  conflicted: 1,
  confirmed_on: 2,
  unconfirmed: 3,
  unknown: 4,
}

const STATUS_COLOR: Record<ZoneStatus, string> = {
  confirmed_out: "#F50000",
  scheduled_out: "#F50000",
  conflicted: "#F50000",
  confirmed_on: "#22C55E",
  unconfirmed: "#94A3B8",
  unknown: "#94A3B8",
}

function hasCoords(zone: ZoneListItem): zone is LocatedZone {
  return typeof zone.lat === "number" && typeof zone.lng === "number"
}

export function MapRoute() {
  const zonesQuery = useAllZones()
  const [navIndex, setNavIndex] = useState<number | null>(null)
  const [flyTarget, setFlyTarget] = useState<{ lat: number; lng: number } | null>(null)

  const sortedZones = useMemo(() => {
    const located = (zonesQuery.data?.pages.flatMap((p) => p.items) ?? []).filter(hasCoords)
    return located.sort(
      (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.name.localeCompare(b.name)
    )
  }, [zonesQuery.data])

  const stepTo = (index: number) => {
    setNavIndex(index)
    const zone = sortedZones[index]
    setFlyTarget({ lat: zone.lat, lng: zone.lng })
  }

  const stepPrev = () =>
    stepTo(navIndex === null ? sortedZones.length - 1 : (navIndex - 1 + sortedZones.length) % sortedZones.length)

  const stepNext = () =>
    stepTo(navIndex === null ? 0 : (navIndex + 1) % sortedZones.length)

  return (
    <div className="fixed inset-y-0 left-1/2 w-full max-w-md -translate-x-1/2 overflow-hidden bg-background">
      <div className="absolute inset-0 isolate">
        <ZonesMap flyTarget={flyTarget} />
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+3.5rem)] z-10 h-40"
        style={{
          background:
            "linear-gradient(0deg, var(--color-background) 64%, color-mix(in srgb, var(--color-background) 0%, transparent) 100%)",
        }}
      />

      <Legend />

      {sortedZones.length > 0 && (
        <ZoneStepperPill
          zone={navIndex !== null ? sortedZones[navIndex] : null}
          index={navIndex}
          total={sortedZones.length}
          onPrev={stepPrev}
          onNext={stepNext}
        />
      )}

      <BottomNav />
    </div>
  )
}

function Legend() {
  return (
    <div className="absolute bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] left-5 z-20 flex flex-col gap-2">
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-full bg-[#F50000]" aria-hidden />
        <span className="text-base font-bold leading-6 text-foreground">Dum</span>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-full bg-[#22C55E]" aria-hidden />
        <span className="text-base font-bold leading-6 text-foreground">Sor</span>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-full bg-[#94A3B8]" aria-hidden />
        <span className="text-base font-bold leading-6 text-foreground">Unconfirmed</span>
      </span>
    </div>
  )
}

function ZoneStepperPill({
  zone,
  index,
  total,
  onPrev,
  onNext,
}: {
  zone: LocatedZone | null
  index: number | null
  total: number
  onPrev: () => void
  onNext: () => void
}) {
  return (
    <div className="absolute bottom-[calc(env(safe-area-inset-bottom)+11rem)] left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full bg-background/90 p-1 shadow-md ring-1 ring-foreground/10 backdrop-blur-sm">
      <button
        onClick={onPrev}
        aria-label="Previous zone"
        className="flex size-9 items-center justify-center rounded-full transition-colors hover:bg-muted active:bg-muted"
      >
        <ChevronLeft className="size-4" />
      </button>

      <div className="flex min-w-0 items-center gap-1.5 px-2">
        {zone ? (
          <>
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ background: STATUS_COLOR[zone.status] }}
              aria-hidden
            />
            <span className="max-w-[110px] truncate text-xs font-medium">{zone.name}</span>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
              {index! + 1}/{total}
            </span>
          </>
        ) : (
          <span className="px-1 text-xs text-muted-foreground">{total} zones</span>
        )}
      </div>

      <button
        onClick={onNext}
        aria-label="Next zone"
        className="flex size-9 items-center justify-center rounded-full transition-colors hover:bg-muted active:bg-muted"
      >
        <ChevronRight className="size-4" />
      </button>
    </div>
  )
}

export default MapRoute
