import { useQuery } from "@tanstack/react-query"

import { apiFetch } from "./client"
import type { ZoneDetailResponse, ZoneListItem, ZoneSearchResult } from "./types"

export const zoneKeys = {
  all: ["zones"] as const,
  list: () => [...zoneKeys.all, "list"] as const,
  search: (q: string) => [...zoneKeys.all, "search", q] as const,
  detail: (id: string) => [...zoneKeys.all, "detail", id] as const,
}

export function listZones(signal?: AbortSignal) {
  return apiFetch<ZoneListItem[]>("/api/v1/zones", { signal })
}

export function searchZones(q: string, signal?: AbortSignal) {
  return apiFetch<ZoneSearchResult[]>("/api/v1/zones/search", { query: { q }, signal })
}

export function getZone(zoneId: string, signal?: AbortSignal) {
  return apiFetch<ZoneDetailResponse>(`/api/v1/zones/${zoneId}`, { signal })
}

export function useZones() {
  return useQuery({
    queryKey: zoneKeys.list(),
    queryFn: ({ signal }) => listZones(signal),
  })
}

export function useZoneSearch(q: string) {
  return useQuery({
    queryKey: zoneKeys.search(q),
    queryFn: ({ signal }) => searchZones(q, signal),
    enabled: q.trim().length >= 2,
  })
}

export function useZone(zoneId: string | undefined) {
  return useQuery({
    queryKey: zoneKeys.detail(zoneId ?? ""),
    queryFn: ({ signal }) => getZone(zoneId!, signal),
    enabled: Boolean(zoneId),
  })
}
