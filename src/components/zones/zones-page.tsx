import { useEffect, useMemo, useRef, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"

import { ChevronDown, Loader2, Plus, Rss, Search } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import NumberFlow from "@number-flow/react"

import { AnimatedListItem } from "@/components/ui/animated-list"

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
  out: (s) => s === "confirmed_out" || s === "conflicted" || s === "scheduled_out",
  on: (s) => s === "confirmed_on",
  unconfirmed: (s) => s === "unconfirmed",
}

export function ZonesPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const deepLinkedZoneId = searchParams.get("zone") ?? undefined
  const zonesQuery = useZones()

  const [filter, setFilter] = useState<Filter>("all")
  const [selectedZoneId, setSelectedZoneId] = useState<string | undefined>(deepLinkedZoneId)
  const [sheetOpen, setSheetOpen] = useState(Boolean(deepLinkedZoneId))
  const [searchOpen, setSearchOpen] = useState(false)

  const openZone = (id: string) => {
    setSelectedZoneId(id)
    setSheetOpen(true)
  }

  const goToReport = () => {
    navigate("/report")
  }

  const allZones = useMemo(() => {
    const items = zonesQuery.data?.pages.flatMap((p) => p.items) ?? []
    const byId = new Map<string, ZoneListItem>()
    for (const z of items) byId.set(z.id, z)
    return Array.from(byId.values())
  }, [zonesQuery.data])

  const filtered = useMemo(() => {
    const predicate = FILTER_PREDICATE[filter]
    return allZones
      .filter((z) => predicate(z.status))
      .sort((a, b) => timestamp(b.last_report_at) - timestamp(a.last_report_at))
  }, [allZones, filter])

  const total = zonesQuery.data?.pages[0]?.total ?? 0
  const totalContributions = zonesQuery.data?.pages[0]?.total_reports ?? 0

  return (
    <div className="relative min-h-svh bg-background pb-[calc(env(safe-area-inset-bottom)+8rem)]">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 pt-[max(env(safe-area-inset-top),3rem)]">
        <Header onSearchClick={() => setSearchOpen(true)} />

        <FilterChips active={filter} onChange={setFilter} />

        <StatsRow count={total} contributions={totalContributions} />

        <ZoneFeed
          isLoading={zonesQuery.isLoading}
          isError={zonesQuery.isError}
          error={zonesQuery.error}
          zones={filtered}
          totalCount={allZones.length}
          filter={filter}
          onSelect={(z) => openZone(z.id)}
          onClearFilter={() => setFilter("all")}
          hasNextPage={zonesQuery.hasNextPage}
          isFetchingNextPage={zonesQuery.isFetchingNextPage}
          onFetchNextPage={() => zonesQuery.fetchNextPage()}
        />
      </div>

      <FloatingActionButton onClick={() => goToReport()} />
      <BottomNav />

      <ZoneDetailDialog
        zoneId={selectedZoneId}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onReport={() => {
          setSheetOpen(false)
          goToReport()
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

function Header({ onSearchClick }: { onSearchClick: () => void }) {
  return (
    <header className="flex flex-col items-start gap-4">
      <Link
        to="/about"
        aria-label="About Odumsor"
        className="-mx-1 inline-flex items-center gap-2 rounded-md px-1 py-0.5 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
      >
        <span className="relative inline-flex size-8 items-center justify-center" aria-hidden>
          <span className="absolute inset-0 rounded-full bg-brand/10" />
          <span className="absolute inset-1.5 rounded-full bg-brand/20" />
          <span className="size-1.5 rounded-full bg-brand" />
        </span>
        <h1 className="font-serif text-[34px] leading-8 tracking-tight text-foreground">
          Odumsor
        </h1>
      </Link>
      <button
        type="button"
        onClick={onSearchClick}
        aria-label="Search zones"
        className={cn(
          "group flex w-full items-center gap-2.5 rounded-full border border-border bg-muted/40 px-4 py-2.5 text-left text-sm",
          "transition-colors hover:border-foreground/20 hover:bg-muted/70",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        )}
      >
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="flex-1 text-muted-foreground">Search zones by name...</span>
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
                "inline-flex items-center justify-center whitespace-nowrap rounded-full px-3 py-1.5 text-xs transition-colors",
                selected
                  ? "border border-brand-muted bg-brand font-serif text-brand-foreground"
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
      <span className="inline-flex items-baseline gap-1 text-sm font-medium text-muted-foreground tabular-nums">
        <NumberFlow value={contributions} />
        contribution{contributions === 1 ? "" : "s"}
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

function ZoneFeed({
  isLoading,
  isError,
  error,
  zones,
  totalCount,
  filter,
  onSelect,
  onClearFilter,
  hasNextPage,
  isFetchingNextPage,
  onFetchNextPage,
}: {
  isLoading: boolean
  isError: boolean
  error: unknown
  zones: ZoneListItem[]
  totalCount: number
  filter: Filter
  onSelect: (zone: ZoneListItem) => void
  onClearFilter: () => void
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onFetchNextPage: () => void
}) {
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage) return
    const node = sentinelRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) onFetchNextPage()
      },
      { rootMargin: "200px" }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, onFetchNextPage])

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
      <AnimatePresence mode="wait">
        <motion.div key={filter} className="flex flex-col gap-3">
          <ZoneListItems zones={zones} onSelect={onSelect} />
        </motion.div>
      </AnimatePresence>
      {hasNextPage && (
        <div
          ref={sentinelRef}
          className="flex items-center justify-center py-4 text-xs text-muted-foreground"
        >
          {isFetchingNextPage ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Loading more zones...
            </span>
          ) : (
            <span className="opacity-0">Scroll for more</span>
          )}
        </div>
      )}
    </div>
  )
}

function ZoneListItems({
  zones,
  onSelect,
}: {
  zones: ZoneListItem[]
  onSelect: (zone: ZoneListItem) => void
}) {
  const isFirstRenderRef = useRef(true)
  const isFirstRender = isFirstRenderRef.current

  useEffect(() => {
    isFirstRenderRef.current = false
  }, [])

  return (
    <>
      {zones.map((zone, i) => (
        <AnimatedListItem
          key={zone.id}
          delay={isFirstRender ? Math.min(i, 5) * 0.04 : 0}
          animateEntry={isFirstRender}
        >
          <ZoneCard zone={zone} onSelect={onSelect} />
        </AnimatedListItem>
      ))}
    </>
  )
}

function FloatingActionButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Submit a new report"
      className={cn(
        "fixed right-5 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-20 inline-flex size-14 items-center justify-center rounded-full",
        "border-[3px] border-brand-muted bg-brand text-brand-foreground shadow-lg",
        "transition-all hover:scale-105 hover:bg-brand-hover active:scale-95",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
      )}
    >
      <Plus className="size-7" aria-hidden />
    </button>
  )
}

function timestamp(iso: string | null): number {
  return iso ? new Date(iso).getTime() : 0
}
