import { apiClient } from "./client.ts"
import type { FacilityType } from "./types.ts"

export type EarningsQuery = {
  from_at?: string
  to_at?: string
  facility_type?: FacilityType
  group_by: "day" | "week" | "month" | "year"
}

type Breakdown = { earnings: string; bookings: number }
type TypeBreakdown = Breakdown & { facility_type: FacilityType }

export type EarningsReport = {
  total_earnings: string
  past_earnings: string
  projected_earnings: string
  total_bookings: number
  average_booking_price: string
  by_period: (Breakdown & { period: string })[]
  by_facility_type: TypeBreakdown[]
  by_facility: (TypeBreakdown & { facility_id: number; facility_name: string })[]
}

export async function getEarnings(query: EarningsQuery, signal: AbortSignal) {
  const result = await apiClient.get<EarningsReport>("/api/v1/earnings/", { query, signal })
  return result.data
}
