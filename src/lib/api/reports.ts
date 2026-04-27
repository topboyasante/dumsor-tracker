import { useMutation, useQueryClient } from "@tanstack/react-query"

import { apiFetch } from "./client"
import type { ReportCreate, ReportResponse } from "./types"
import { zoneKeys } from "./zones"

export function submitReport(body: ReportCreate) {
  return apiFetch<ReportResponse>("/api/v1/reports", { method: "POST", body })
}

export function useSubmitReport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: submitReport,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: zoneKeys.lists() })
      queryClient.invalidateQueries({ queryKey: zoneKeys.detail(data.zone.id) })
    },
  })
}
