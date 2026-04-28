import { useQuery } from "@tanstack/react-query"

import { apiFetch } from "./client"
import type { ScheduleListItem, ScheduleResponse } from "./types"

export const scheduleKeys = {
  all: ["schedules"] as const,
  lists: () => [...scheduleKeys.all, "list"] as const,
  detail: (id: string) => [...scheduleKeys.all, "detail", id] as const,
}

export function listSchedules(signal?: AbortSignal) {
  return apiFetch<ScheduleListItem[]>("/api/v1/schedules", { signal })
}

export function getSchedule(scheduleId: string, signal?: AbortSignal) {
  return apiFetch<ScheduleResponse>(`/api/v1/schedules/${scheduleId}`, { signal })
}

export function useSchedules() {
  return useQuery({
    queryKey: scheduleKeys.lists(),
    queryFn: ({ signal }) => listSchedules(signal),
  })
}

export function useSchedule(scheduleId: string | undefined) {
  return useQuery({
    queryKey: scheduleKeys.detail(scheduleId ?? ""),
    queryFn: ({ signal }) => getSchedule(scheduleId!, signal),
    enabled: Boolean(scheduleId),
  })
}
