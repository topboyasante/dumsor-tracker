import { useMemo, useState } from "react"
import { Plus, Search, Zap } from "lucide-react"

import { ReportDialog } from "./report-dialog"
import { ZoneCard } from "./zone-card"
import { ZoneDetailSheet } from "./zone-detail-sheet"
import { StatusBadge } from "./status-badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card } from "@/components/ui/card"
import { useDebouncedValue } from "@/lib/use-debounced-value"
import { useZoneSearch, useZones } from "@/lib/api"
import type { ZoneListItem, ZoneSearchResult } from "@/lib/api"

export function ZonesPage() {
  const [query, setQuery] = useState("")
  const debouncedQuery = useDebouncedValue(query.trim(), 300)
  const isSearching = debouncedQuery.length >= 2

  const zonesQuery = useZones()
  const searchQuery = useZoneSearch(debouncedQuery)

  const [selectedZoneId, setSelectedZoneId] = useState<string | undefined>()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportZoneId, setReportZoneId] = useState<string | undefined>()

  const openZone = (id: string) => {
    setSelectedZoneId(id)
    setSheetOpen(true)
  }

  const openReport = (zoneId?: string) => {
    setReportZoneId(zoneId)
    setReportOpen(true)
  }

  const summary = useMemo(() => buildSummary(zonesQuery.data ?? []), [zonesQuery.data])

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-lg bg-foreground text-background">
              <Zap className="size-5" aria-hidden />
            </div>
            <div>
              <h1 className="text-xl font-semibold leading-tight">Dumsor Tracker</h1>
              <p className="text-sm text-muted-foreground">Live power outage reports</p>
            </div>
          </div>
          <Button onClick={() => openReport()} className="gap-1.5">
            <Plus className="size-4" aria-hidden />
            Report
          </Button>
        </div>
        {!zonesQuery.isLoading && zonesQuery.data && zonesQuery.data.length > 0 && (
          <SummaryStrip summary={summary} />
        )}
      </header>

      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search zones by name..."
          className="pl-9"
          aria-label="Search zones"
        />
      </div>

      {isSearching ? (
        <SearchResults
          query={debouncedQuery}
          isLoading={searchQuery.isLoading}
          isError={searchQuery.isError}
          error={searchQuery.error}
          results={searchQuery.data ?? []}
          onSelect={(z) => openZone(z.id)}
        />
      ) : (
        <ZoneList
          isLoading={zonesQuery.isLoading}
          isError={zonesQuery.isError}
          error={zonesQuery.error}
          zones={zonesQuery.data ?? []}
          onSelect={(z) => openZone(z.id)}
        />
      )}

      <ZoneDetailSheet
        zoneId={selectedZoneId}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onReport={(id) => {
          setSheetOpen(false)
          openReport(id)
        }}
      />

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        defaultZoneId={reportZoneId}
      />
    </div>
  )
}

function ZoneList({
  isLoading,
  isError,
  error,
  zones,
  onSelect,
}: {
  isLoading: boolean
  isError: boolean
  error: unknown
  zones: ZoneListItem[]
  onSelect: (zone: ZoneListItem) => void
}) {
  if (isLoading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[88px] rounded-xl" />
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

  if (zones.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Zap />
          </EmptyMedia>
          <EmptyTitle>No zones yet</EmptyTitle>
          <EmptyDescription>
            Submit a report to start tracking outages in your area.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {zones.map((zone) => (
        <ZoneCard key={zone.id} zone={zone} onSelect={onSelect} />
      ))}
    </div>
  )
}

function SearchResults({
  query,
  isLoading,
  isError,
  error,
  results,
  onSelect,
}: {
  query: string
  isLoading: boolean
  isError: boolean
  error: unknown
  results: ZoneSearchResult[]
  onSelect: (zone: ZoneSearchResult) => void
}) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-12 rounded-lg" />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Search failed</AlertTitle>
        <AlertDescription>
          {error instanceof Error ? error.message : "Unknown error"}
        </AlertDescription>
      </Alert>
    )
  }

  if (results.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Search />
          </EmptyMedia>
          <EmptyTitle>No matches</EmptyTitle>
          <EmptyDescription>
            Nothing found for "{query}". Try a different name.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent />
      </Empty>
    )
  }

  return (
    <ul className="flex flex-col gap-2">
      {results.map((zone) => (
        <li key={zone.id}>
          <Card
            role="button"
            tabIndex={0}
            onClick={() => onSelect(zone)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                onSelect(zone)
              }
            }}
            className="cursor-pointer flex-row items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="min-w-0">
              <div className="truncate font-medium">{zone.name}</div>
              <div className="truncate text-xs text-muted-foreground">{zone.region}</div>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  )
}

type Summary = {
  total: number
  out: number
  on: number
  unconfirmed: number
}

function buildSummary(zones: ZoneListItem[]): Summary {
  return zones.reduce<Summary>(
    (acc, z) => {
      acc.total += 1
      if (z.status === "confirmed_out") acc.out += 1
      else if (z.status === "confirmed_on") acc.on += 1
      else if (z.status === "unconfirmed" || z.status === "conflicted") acc.unconfirmed += 1
      return acc
    },
    { total: 0, out: 0, on: 0, unconfirmed: 0 }
  )
}

function SummaryStrip({ summary }: { summary: Summary }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <span className="tabular-nums">{summary.total} zones tracked</span>
      <span aria-hidden>·</span>
      <StatusBadge status="confirmed_out" label={`${summary.out} out`} />
      <StatusBadge status="confirmed_on" label={`${summary.on} on`} />
      {summary.unconfirmed > 0 && (
        <StatusBadge status="unconfirmed" label={`${summary.unconfirmed} unconfirmed`} />
      )}
    </div>
  )
}
