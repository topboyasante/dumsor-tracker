import { useState } from "react"
import { MapPin, Search } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useDebouncedValue } from "@/lib/use-debounced-value"
import { useZoneSearch } from "@/lib/api"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (zoneId: string) => void
}

export function ZoneSearchDialog({ open, onOpenChange, onSelect }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-3 p-0 sm:max-w-md">
        <DialogHeader className="px-5 pb-1 pt-5">
          <DialogTitle className="font-serif text-2xl font-normal tracking-tight">
            Find a zone
          </DialogTitle>
          <DialogDescription>Search by zone name across regions.</DialogDescription>
        </DialogHeader>
        {open && <SearchBody onSelect={onSelect} />}
      </DialogContent>
    </Dialog>
  )
}

function SearchBody({ onSelect }: { onSelect: (zoneId: string) => void }) {
  const [query, setQuery] = useState("")
  const debounced = useDebouncedValue(query.trim(), 250)
  const isSearching = debounced.length >= 2
  const { data, isLoading } = useZoneSearch(debounced)

  return (
    <div className="flex flex-col gap-3">
      <div className="relative px-5">
        <Search
          className="pointer-events-none absolute top-1/2 left-8 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type at least 2 characters..."
          className="pl-9"
          aria-label="Search zones"
        />
      </div>

      <div className="max-h-[60vh] overflow-y-auto px-2 pb-4">
        {!isSearching ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            Start typing to search.
          </p>
        ) : isLoading ? (
          <div className="flex flex-col gap-1 p-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-md" />
            ))}
          </div>
        ) : !data || data.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            No matches for "{debounced}".
          </p>
        ) : (
          <ul className="flex flex-col">
            {data.map((zone) => (
              <li key={zone.id}>
                <button
                  type="button"
                  onClick={() => onSelect(zone.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{zone.name}</div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="size-3" aria-hidden />
                      {zone.region}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
