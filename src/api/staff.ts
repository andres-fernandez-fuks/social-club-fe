import { apiClient } from "./client.ts"
import { createResourceService } from "./resource.ts"

export type StaffPeriod = {
  id: number
  person_id: number
  employee_number: string
  job_type:
    | "maintenance"
    | "cleaning"
    | "receptionist"
    | "administrator"
    | "manager"
    | "instructor"
    | "lifeguard"
    | "security"
    | "groundskeeper"
    | "other"
  employment_type: "full_time" | "part_time" | "contractor" | "temporary"
  started_on: string
  ended_on: string | null
  active: boolean
  monthly_salary: string
  notes: string | null
}

export const { list: listStaff } = createResourceService<StaffPeriod, never, never, never>(
  apiClient,
  "/api/v1/staff",
)
