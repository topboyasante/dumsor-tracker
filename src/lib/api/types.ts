export type ZoneStatus =
  | "unknown"
  | "unconfirmed"
  | "confirmed_out"
  | "confirmed_on"
  | "conflicted"
  | "scheduled_out"

export type ReportStatus = "on" | "out"

export type ReportCreate = {
  status: ReportStatus
  lat?: number | null
  lng?: number | null
  zone_id?: string | null
}

export type ZoneStatusResponse = {
  id: string
  name: string
  status: ZoneStatus
  label: string
  report_count: number
}

export type ReportResponse = {
  report_id: string
  zone: ZoneStatusResponse
}

export type ZoneListItem = {
  id: string
  name: string
  region: string
  status: ZoneStatus
  label: string
  last_report_at: string | null
  lat?: number | null
  lng?: number | null
}

export type ZoneSearchResult = {
  id: string
  name: string
  region: string
}

export type PaginatedZones = {
  items: ZoneListItem[]
  total: number
  total_reports: number
  page: number
  limit: number
  pages: number
}

export type ETAResult = {
  average_duration_min: number
  elapsed_min: number
  remaining_min: number
  estimated_on_at: string
  label: string
  based_on_outages: number
}

export type FeedEntry = {
  status: string
  count: number
  last_seen: string
  label: string
}

export type ZoneScheduleItem = {
  id: string
  title: string
  reason: string | null
  start_at: string
  end_at: string
}

export type ZoneDetailResponse = {
  id: string
  name: string
  region: string
  status: ZoneStatus
  label: string
  last_report_at: string | null
  outage_started_at: string | null
  eta: ETAResult | null
  feed: FeedEntry[]
  upcoming_schedules: ZoneScheduleItem[]
  lat?: number | null
  lng?: number | null
}

export type ScheduleListItem = {
  id: string
  title: string
  reason: string | null
  start_at: string
  end_at: string
  zone_count: number
}

export type ScheduleZoneResult = {
  raw_name: string
  zone_id: string | null
  zone_name: string | null
}

export type ScheduleResponse = {
  id: string
  title: string
  reason: string | null
  start_at: string
  end_at: string
  created_at: string
  matched_zones: ScheduleZoneResult[]
  unmatched_count: number
}

export type AdminOverview = {
  reports_today: number
  active_zones: number
  confirmed_out_zones: number
  most_active_zones: Record<string, unknown>[]
  avg_outage_duration_min: number | null
}

export type AdminZoneItem = {
  id: string
  name: string
  region: string
  status: ZoneStatus
  report_count: number
  is_suppressed: boolean
}

export type ZoneSuppressRequest = {
  is_suppressed: boolean
}

export type ScheduleCreate = {
  title: string
  reason?: string | null
  start_at: string
  end_at: string
  area_names: string[]
}

export type RotationGenerateRequest = {
  reason: string
  start_date: string
  end_date: string
  starting_group: string
  region: string
}

export type RotationGenerateResponse = {
  schedules_created: number
  region: string
  start_date: string
  end_date: string
}

export type LoadGroupCreate = {
  name: string
  region: string
}

export type LoadGroupZoneResult = {
  raw_name: string
  zone_id: string | null
  zone_name: string | null
}

export type LoadGroupResponse = {
  id: string
  name: string
  region: string
  zone_count: number
  matched_count: number
  zones: LoadGroupZoneResult[]
}

export type AddAreasRequest = {
  area_names: string[]
}

export type ValidationError = {
  loc: (string | number)[]
  msg: string
  type: string
}

export type HTTPValidationError = {
  detail?: ValidationError[]
}
