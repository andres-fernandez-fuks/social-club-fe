import { apiClient } from "./client.ts"
import type { FacilityType } from "./types.ts"

export type EarningsQuery = {
  from_at?: string
  to_at?: string
  facility_type?: FacilityType
  group_by: "day" | "week" | "month" | "year"
}

type Breakdown = { revenue: string; bookings: number }
type TypeBreakdown = Breakdown & { facility_type: FacilityType }

export type RevenueReport = {
  total_revenue: string
  past_revenue: string
  projected_revenue: string
  total_bookings: number
  average_booking_price: string
  by_period: (Breakdown & { period: string })[]
  by_facility_type: TypeBreakdown[]
  by_facility: (TypeBreakdown & { facility_id: number; facility_name: string })[]
}

export type ExpenseReport = {
  expense_breakdown: { salaries: string; maintenance: string }
  total_expenses: string
  past_expenses: string
  projected_expenses: string
  by_job_type: { job_type: string; expenses: string }[]
  by_employment_type: { employment_type: string; expenses: string }[]
  by_period: { period: string; expenses: string }[]
}
export type SummaryReport = {
  expense_breakdown: ExpenseReport["expense_breakdown"]
  total_revenue: string
  total_expenses: string
  net_profit: string
  past_net_profit: string
  projected_net_profit: string
  profit_margin: string | null
  by_period: { period: string; revenue: string; expenses: string; net_profit: string }[]
}
export type ReportKind = "revenue" | "expenses" | "summary"

export async function getReport(kind: ReportKind, query: EarningsQuery, signal: AbortSignal) {
  const path = "/api/v1/financials/" + kind
  const options = { query, signal }
  switch (kind) {
    case "revenue":
      return { kind, data: (await apiClient.get<RevenueReport>(path, options)).data } as const
    case "expenses":
      return { kind, data: (await apiClient.get<ExpenseReport>(path, options)).data } as const
    case "summary":
      return { kind, data: (await apiClient.get<SummaryReport>(path, options)).data } as const
  }
}
