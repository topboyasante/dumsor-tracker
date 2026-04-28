import type { ValidationError } from "./types"

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000"

export type ApiErrorDetail = string | ValidationError[]

export class ApiError extends Error {
  status: number
  detail?: ApiErrorDetail

  constructor(status: number, message: string, detail?: ApiErrorDetail) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.detail = detail
  }
}

export function apiErrorMessage(err: unknown, fallback = "Something went wrong"): string {
  if (err instanceof ApiError) {
    if (Array.isArray(err.detail) && err.detail.length > 0) {
      return err.detail
        .map((d) => (typeof d === "string" ? d : d?.msg))
        .filter((m): m is string => Boolean(m))
        .join(", ")
    }
    if (typeof err.detail === "string" && err.detail) {
      return err.detail
    }
    return err.message
  }
  if (err instanceof Error) return err.message
  return fallback
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"
  query?: Record<string, string | number | boolean | undefined>
  body?: unknown
  signal?: AbortSignal
  headers?: Record<string, string>
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = new URL(path, BASE_URL)
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", query, body, signal, headers } = options

  const finalHeaders: Record<string, string> = { ...(headers ?? {}) }
  if (body !== undefined) finalHeaders["Content-Type"] = "application/json"

  const response = await fetch(buildUrl(path, query), {
    method,
    signal,
    headers: Object.keys(finalHeaders).length > 0 ? finalHeaders : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (!response.ok) {
    let detail: ApiErrorDetail | undefined
    try {
      const errBody = (await response.json()) as { detail?: ApiErrorDetail }
      detail = errBody.detail
    } catch {
      // non-JSON error body; leave detail undefined
    }
    throw new ApiError(response.status, `Request failed: ${response.status}`, detail)
  }

  if (response.status === 204) return undefined as T
  const contentLength = response.headers.get("content-length")
  if (contentLength === "0") return undefined as T

  return response.json() as Promise<T>
}
