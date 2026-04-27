import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ChevronDown, Plus, Rss } from "lucide-react"

import { BottomNav } from "./bottom-nav"
import { ZoneCard } from "./zone-card"
import { ZoneDetailDialog } from "./zone-detail-dialog"
import { ZoneSearchDialog } from "./zone-search-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { cn } from "@/lib/utils"
import { useZones } from "@/lib/api"
import type { ZoneListItem, ZoneStatus } from "@/lib/api"

type Filter = "all" | "out" | "on" | "unconfirmed"

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All zones" },
  { id: "out", label: "Power out" },
  { id: "unconfirmed", label: "Unconfirmed" },
  { id: "on", label: "Power restored" },
]

const FILTER_PREDICATE: Record<Filter, (s: ZoneStatus) => boolean> = {
  all: () => true,
  out: (s) => s === "confirmed_out" || s === "conflicted",
  on: (s) => s === "confirmed_on",
  unconfirmed: (s) => s === "unconfirmed",
}

export function ZonesPage() {
  const navigate = useNavigate()
  const zonesQuery = useZones()

  const [filter, setFilter] = useState<Filter>("all")
  const [selectedZoneId, setSelectedZoneId] = useState<string | undefined>()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const openZone = (id: string) => {
    setSelectedZoneId(id)
    setSheetOpen(true)
  }

  const goToReport = (zoneId?: string) => {
    navigate(zoneId ? `/report?zone=${zoneId}` : "/report")
  }

  const filtered = useMemo(() => {
    const zones = zonesQuery.data ?? []
    const predicate = FILTER_PREDICATE[filter]
    return zones
      .filter((z) => predicate(z.status))
      .sort((a, b) => relevanceScore(b) - relevanceScore(a))
  }, [zonesQuery.data, filter])

  const totalContributions = useMemo(
    () => (zonesQuery.data ?? []).reduce((sum, z) => sum + (z.last_report_at ? 1 : 0), 0),
    [zonesQuery.data]
  )

  return (
    <div className="relative min-h-svh bg-background pb-32">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 pt-12">
        <Header onChangeLocation={() => setSearchOpen(true)} />

        <FilterChips active={filter} onChange={setFilter} />

        <StatsRow count={zonesQuery.data?.length ?? 0} contributions={totalContributions} />

        <ZoneFeed
          isLoading={zonesQuery.isLoading}
          isError={zonesQuery.isError}
          error={zonesQuery.error}
          zones={filtered}
          totalCount={zonesQuery.data?.length ?? 0}
          filter={filter}
          onSelect={(z) => openZone(z.id)}
          onClearFilter={() => setFilter("all")}
        />
      </div>

      <FloatingActionButton onClick={() => goToReport()} />
      <BottomNav />

      <ZoneDetailDialog
        zoneId={selectedZoneId}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onReport={(id) => {
          setSheetOpen(false)
          goToReport(id)
        }}
      />

      <ZoneSearchDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        onSelect={(id) => {
          setSearchOpen(false)
          openZone(id)
        }}
      />
    </div>
  )
}

function Header({ onChangeLocation }: { onChangeLocation: () => void }) {
  return (
    <header className="flex flex-col items-start gap-2">
      <div className="flex items-center gap-2">
        <span className="relative inline-flex size-8 items-center justify-center" aria-hidden>
          <span className="absolute inset-0 rounded-full bg-brand/10" />
          <span className="absolute inset-1.5 rounded-full bg-brand/20" />
          <span className="size-1.5 rounded-full bg-brand" />
        </span>
        <h1 className="font-serif text-[34px] leading-8 tracking-tight text-foreground">
          Odumsor
        </h1>
      </div>
      <button
        type="button"
        onClick={onChangeLocation}
        className="border-b border-brand pb-0.5 text-sm font-medium text-brand transition-colors hover:text-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
      >
        Search zones
      </button>
    </header>
  )
}

function FilterChips({
  active,
  onChange,
}: {
  active: Filter
  onChange: (f: Filter) => void
}) {
  return (
    <div className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex w-max items-start gap-1.5">
        {FILTERS.map((chip) => {
          const selected = chip.id === active
          return (
            <button
              key={chip.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(chip.id)}
              className={cn(
                "inline-flex items-center justify-center whitespace-nowrap rounded-full px-4 py-2.5 text-base transition-colors",
                selected
                  ? "border-2 border-brand-muted bg-brand font-serif text-brand-foreground"
                  : "border border-border bg-muted/40 font-serif font-light text-foreground hover:bg-muted"
              )}
            >
              {chip.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function StatsRow({
  count,
  contributions,
}: {
  count: number
  contributions: number
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-medium text-muted-foreground tabular-nums">
        {formatCount(contributions)} contribution{contributions === 1 ? "" : "s"}
      </span>
      <span className="h-px flex-1 bg-border" aria-hidden />
      <button
        type="button"
        className="inline-flex items-center gap-1 text-sm font-medium text-foreground/80 hover:text-foreground"
        aria-label="Sort by recency"
      >
        Recently active
        <ChevronDown className="size-4" aria-hidden />
      </button>
      <span className="sr-only">Showing {count} zones</span>
    </div>
  )
}

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`
  return String(n)
}

function ZoneFeed({
  isLoading,
  isError,
  error,
  zones,
  totalCount,
  filter,
  onSelect,
  onClearFilter,
}: {
  isLoading: boolean
  isError: boolean
  error: unknown
  zones: ZoneListItem[]
  totalCount: number
  filter: Filter
  onSelect: (zone: ZoneListItem) => void
  onClearFilter: () => void
}) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-[148px] rounded-xl" />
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

  if (totalCount === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Rss />
          </EmptyMedia>
          <EmptyTitle>No zones yet</EmptyTitle>
          <EmptyDescription>
            Submit a report to start tracking outages in your area.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (zones.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Nothing matches "{FILTERS.find((f) => f.id === filter)?.label}"</EmptyTitle>
          <EmptyDescription>
            <button
              type="button"
              onClick={onClearFilter}
              className="text-brand underline-offset-4 hover:underline"
            >
              Clear filter
            </button>
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {zones.map((zone) => (
        <ZoneCard key={zone.id} zone={zone} onSelect={onSelect} />
      ))}
    </div>
  )
}

function FloatingActionButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Submit a new report"
      className={cn(
        "fixed right-6 bottom-24 z-20 inline-flex size-14 items-center justify-center rounded-full",
        "border-[3px] border-brand-muted bg-brand text-brand-foreground shadow-lg",
        "transition-all hover:scale-105 hover:bg-brand-hover",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
      )}
    >
      <Plus className="size-7" aria-hidden />
    </button>
  )
}

function relevanceScore(zone: ZoneListItem): number {
  const recency = zone.last_report_at ? new Date(zone.last_report_at).getTime() : 0
  const severity =
    zone.status === "confirmed_out"
      ? 3
      : zone.status === "conflicted"
        ? 2
        : zone.status === "unconfirmed"
          ? 1
          : 0
  return recency + severity * 1_000_000
}
