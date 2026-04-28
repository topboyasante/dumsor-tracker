import { useEffect } from "react"
import { useInfiniteQuery, useQuery } from "@tanstack/react-query"

import { apiFetch } from "./client"
import type {
  PaginatedZones,
  ZoneDetailResponse,
  ZoneSearchResult,
} from "./types"

const DEFAULT_LIMIT = 20

export const zoneKeys = {
  all: ["zones"] as const,
  lists: () => [...zoneKeys.all, "list"] as const,
  listInfinite: (limit: number) => [...zoneKeys.lists(), "infinite", { limit }] as const,
  listPage: (page: number, limit: number) =>
    [...zoneKeys.lists(), "page", { page, limit }] as const,
  search: (q: string) => [...zoneKeys.all, "search", q] as const,
  detail: (id: string) => [...zoneKeys.all, "detail", id] as const,
}

export function listZones(
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal
) {
  return apiFetch<PaginatedZones>("/api/v1/zones", {
    query: { page: params.page, limit: params.limit },
    signal,
  })
}

export function searchZones(q: string, signal?: AbortSignal) {
  return apiFetch<ZoneSearchResult[]>("/api/v1/zones/search", { query: { q }, signal })
}

export function getZone(zoneId: string, signal?: AbortSignal) {
  return apiFetch<ZoneDetailResponse>(`/api/v1/zones/${zoneId}`, { signal })
}

export function useZones(limit: number = DEFAULT_LIMIT) {
  return useInfiniteQuery({
    queryKey: zoneKeys.listInfinite(limit),
    queryFn: ({ pageParam, signal }) =>
      listZones({ page: pageParam, limit }, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
  })
}

export function useAllZones(limit: number = DEFAULT_LIMIT) {
  const query = useZones(limit)
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query

  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  return query
}

export function useZonesPage(page: number = 1, limit: number = DEFAULT_LIMIT) {
  return useQuery({
    queryKey: zoneKeys.listPage(page, limit),
    queryFn: ({ signal }) => listZones({ page, limit }, signal),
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
