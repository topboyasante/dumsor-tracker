import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { apiFetch } from "./client"
import { scheduleKeys } from "./schedules"
import type {
  AddAreasRequest,
  AdminOverview,
  AdminZoneItem,
  LoadGroupCreate,
  LoadGroupResponse,
  RotationGenerateRequest,
  RotationGenerateResponse,
  ScheduleCreate,
  ScheduleListItem,
  ScheduleResponse,
  ZoneSuppressRequest,
} from "./types"
import { zoneKeys } from "./zones"

const ADMIN_HEADER = "x-admin-key"

function authHeaders(key: string): Record<string, string> {
  return { [ADMIN_HEADER]: key }
}

export const adminKeys = {
  all: ["admin"] as const,
  overview: () => [...adminKeys.all, "overview"] as const,
  zones: () => [...adminKeys.all, "zones"] as const,
  schedules: () => [...adminKeys.all, "schedules"] as const,
  groups: () => [...adminKeys.all, "groups"] as const,
}

export function getAdminOverview(key: string, signal?: AbortSignal) {
  return apiFetch<AdminOverview>("/api/v1/admin/overview", {
    headers: authHeaders(key),
    signal,
  })
}

export function listAdminZones(key: string, signal?: AbortSignal) {
  return apiFetch<AdminZoneItem[]>("/api/v1/admin/zones", {
    headers: authHeaders(key),
    signal,
  })
}

export function suppressZone(
  key: string,
  zoneId: string,
  body: ZoneSuppressRequest
) {
  return apiFetch<AdminZoneItem>(`/api/v1/admin/zones/${zoneId}`, {
    method: "PATCH",
    headers: authHeaders(key),
    body,
  })
}

export function listAdminSchedules(key: string, signal?: AbortSignal) {
  return apiFetch<ScheduleListItem[]>("/api/v1/admin/schedules", {
    headers: authHeaders(key),
    signal,
  })
}

export function createAdminSchedule(key: string, body: ScheduleCreate) {
  return apiFetch<ScheduleResponse>("/api/v1/admin/schedules", {
    method: "POST",
    headers: authHeaders(key),
    body,
  })
}

export function deleteAdminSchedule(key: string, scheduleId: string) {
  return apiFetch<void>(`/api/v1/admin/schedules/${scheduleId}`, {
    method: "DELETE",
    headers: authHeaders(key),
  })
}

export function generateRotation(key: string, body: RotationGenerateRequest) {
  return apiFetch<RotationGenerateResponse>(
    "/api/v1/admin/schedules/rotation",
    {
      method: "POST",
      headers: authHeaders(key),
      body,
    }
  )
}

export function listLoadGroups(key: string, signal?: AbortSignal) {
  return apiFetch<LoadGroupResponse[]>("/api/v1/admin/groups", {
    headers: authHeaders(key),
    signal,
  })
}

export function createLoadGroup(key: string, body: LoadGroupCreate) {
  return apiFetch<LoadGroupResponse>("/api/v1/admin/groups", {
    method: "POST",
    headers: authHeaders(key),
    body,
  })
}

export function addAreasToGroup(
  key: string,
  groupId: string,
  body: AddAreasRequest
) {
  return apiFetch<LoadGroupResponse>(
    `/api/v1/admin/groups/${groupId}/areas`,
    {
      method: "POST",
      headers: authHeaders(key),
      body,
    }
  )
}

export function deleteLoadGroup(key: string, groupId: string) {
  return apiFetch<void>(`/api/v1/admin/groups/${groupId}`, {
    method: "DELETE",
    headers: authHeaders(key),
  })
}

export function useAdminOverview(key: string | null) {
  return useQuery({
    queryKey: adminKeys.overview(),
    queryFn: ({ signal }) => getAdminOverview(key!, signal),
    enabled: Boolean(key),
  })
}

export function useAdminZones(key: string | null) {
  return useQuery({
    queryKey: adminKeys.zones(),
    queryFn: ({ signal }) => listAdminZones(key!, signal),
    enabled: Boolean(key),
  })
}

export function useAdminSchedules(key: string | null) {
  return useQuery({
    queryKey: adminKeys.schedules(),
    queryFn: ({ signal }) => listAdminSchedules(key!, signal),
    enabled: Boolean(key),
  })
}

export function useAdminGroups(key: string | null) {
  return useQuery({
    queryKey: adminKeys.groups(),
    queryFn: ({ signal }) => listLoadGroups(key!, signal),
    enabled: Boolean(key),
  })
}

export function useSuppressZone(key: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ zoneId, isSuppressed }: { zoneId: string; isSuppressed: boolean }) =>
      suppressZone(key!, zoneId, { is_suppressed: isSuppressed }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.zones() })
      qc.invalidateQueries({ queryKey: adminKeys.overview() })
      qc.invalidateQueries({ queryKey: zoneKeys.all })
    },
  })
}

export function useCreateSchedule(key: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: ScheduleCreate) => createAdminSchedule(key!, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.schedules() })
      qc.invalidateQueries({ queryKey: scheduleKeys.all })
      qc.invalidateQueries({ queryKey: zoneKeys.all })
    },
  })
}

export function useDeleteSchedule(key: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (scheduleId: string) => deleteAdminSchedule(key!, scheduleId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.schedules() })
      qc.invalidateQueries({ queryKey: scheduleKeys.all })
      qc.invalidateQueries({ queryKey: zoneKeys.all })
    },
  })
}

export function useGenerateRotation(key: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: RotationGenerateRequest) => generateRotation(key!, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.schedules() })
      qc.invalidateQueries({ queryKey: scheduleKeys.all })
      qc.invalidateQueries({ queryKey: zoneKeys.all })
    },
  })
}

export function useCreateLoadGroup(key: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: LoadGroupCreate) => createLoadGroup(key!, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.groups() })
    },
  })
}

export function useAddAreasToGroup(key: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ groupId, areaNames }: { groupId: string; areaNames: string[] }) =>
      addAreasToGroup(key!, groupId, { area_names: areaNames }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.groups() })
    },
  })
}

export function useDeleteLoadGroup(key: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (groupId: string) => deleteLoadGroup(key!, groupId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.groups() })
    },
  })
}
