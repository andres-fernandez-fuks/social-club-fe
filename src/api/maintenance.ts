import { apiClient, parsePagination, type QueryValue } from "./client.ts"
import type { Booking, PageParams } from "./types.ts"

export const taskTypes = ["preventive", "corrective", "emergency", "inspection"] as const
export const priorities = ["low", "medium", "high", "critical"] as const
export const statuses = ["pending", "scheduled", "in_progress", "completed", "cancelled"] as const
export type TaskStatus = (typeof statuses)[number]
export type Task = {
  id: number
  title: string
  description: string | null
  maintenance_type: (typeof taskTypes)[number]
  priority: (typeof priorities)[number]
  status: TaskStatus
  facility_id: number | null
  staff_id: number | null
  blocks_facility: boolean
  scheduled_at: string | null
  started_at: string | null
  completed_at: string | null
  estimated_cost: string | null
  actual_cost: string | null
  notes: string | null
}
export type TaskWrite = Omit<Task, "id" | "started_at" | "completed_at">
const base = "/api/v1/maintenance/"
async function page<T>(url: string, query: Record<string, QueryValue>, signal: AbortSignal) {
  const { data, headers } = await apiClient.get<T[]>(url, { query, signal })
  return { items: data, pagination: parsePagination(headers.get("X-Pagination")) }
}
export const maintenance = {
  list: (query: Record<string, QueryValue>, signal: AbortSignal) => page<Task>(base, query, signal),
  create: (body: TaskWrite) => apiClient.post<Task>(base, body),
  patch: (id: number, body: Partial<TaskWrite>) => apiClient.patch<Task>(base + id, body),
  affected: (task: Task, params: PageParams, signal: AbortSignal) =>
    page<Booking>(base + task.id + "/bookings", params, signal),
  // For an early start or a newly enabled block the saved task's impact window is too narrow.
  activeBookings: (facilityId: number, now: string, params: PageParams, signal: AbortSignal) =>
    page<Booking>(
      "/api/v1/bookings/",
      {
        ...params,
        facility_id: facilityId,
        end_at__gt: now,
        status__ne: "cancelled",
        sort: "start_at,id",
      },
      signal,
    ),
}
