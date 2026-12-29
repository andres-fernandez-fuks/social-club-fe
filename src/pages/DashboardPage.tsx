import { useEffect, useState } from "react"
import Alert from "@mui/material/Alert"
import Box from "@mui/material/Box"
import Paper from "@mui/material/Paper"
import Stack from "@mui/material/Stack"
import Typography from "@mui/material/Typography"
import { useTheme } from "@mui/material/styles"
import { BarChart } from "@mui/x-charts/BarChart"
import { LineChart } from "@mui/x-charts/LineChart"
import { PieChart } from "@mui/x-charts/PieChart"
import { facilitiesService } from "../api/facilities.ts"
import { ApiError } from "../api/errors.ts"
import { listAll } from "../api/listAll.ts"
import { membershipsService } from "../api/memberships.ts"
import { personsService } from "../api/persons.ts"
import type { Facility, Membership, Person } from "../api/types.ts"
import {
  facilityTypeOptions,
  membershipCategoryOptions,
  membershipStatusOptions,
} from "../club/options.ts"
import "./DashboardPage.css"

type DashboardData = {
  persons: Person[]
  memberships: Membership[]
  facilities: Facility[]
}

const emptyDashboard: DashboardData = { persons: [], memberships: [], facilities: [] }

export function DashboardPage() {
  const theme = useTheme()
  const chart = theme.vars?.palette.chart ?? theme.palette.chart
  const chartColors = [chart[1], chart[2], chart[3], chart[4]]
  const statusColors = [chart[1], chart[3], chart[4], chart[2]]
  const [data, setData] = useState<DashboardData>(emptyDashboard)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const [persons, memberships, facilities] = await Promise.all([
          listAll(personsService.list, controller.signal),
          listAll(membershipsService.list, controller.signal),
          listAll(facilitiesService.list, controller.signal),
        ])
        setData({ persons, memberships, facilities })
        setError(null)
      } catch (caught) {
        if (controller.signal.aborted) {
          return
        }
        setData(emptyDashboard)
        setError(caught instanceof ApiError ? caught.message : "Could not load dashboard data")
      }
    }

    void load()
    return () => controller.abort()
  }, [])

  const membershipsByCategory = countByOptions(
    data.memberships.map((membership) => membership.category),
    membershipCategoryOptions,
  )
  const membershipsByStatus = countByOptions(
    data.memberships.map((membership) => membership.status),
    membershipStatusOptions,
  )
  const facilitiesByType = countByOptions(
    data.facilities.map((facility) => facility.facility_type),
    facilityTypeOptions,
  )
  const membershipsByDay = countByDay(data.memberships.map((membership) => membership.started_on))
  const activeMemberships = data.memberships.filter(
    (membership) => membership.status === "active",
  ).length
  const pendingMemberships = data.memberships.filter(
    (membership) => membership.status === "pending",
  ).length
  const availableFacilities = data.facilities.filter(
    (facility) => facility.status === "available",
  ).length

  return (
    <section className="dashboard">
      <Typography variant="h4" component="h1">
        Dashboard
      </Typography>
      <Typography color="text.secondary">
        Club overview for persons, memberships, and facilities.
      </Typography>
      {error ? <Alert severity="error">{error}</Alert> : null}

      <Box className="dashboard-stats">
        <StatCard label="Persons" value={data.persons.length} />
        <StatCard label="Active memberships" value={activeMemberships} />
        <StatCard label="Pending memberships" value={pendingMemberships} />
        <StatCard label="Available facilities" value={availableFacilities} />
      </Box>

      <Box className="dashboard-charts">
        <Paper className="dashboard-chart">
          <Typography variant="h6">Memberships by category</Typography>
          <BarChart
            height={220}
            xAxis={[
              {
                data: membershipsByCategory.labels,
                scaleType: "band",
                categoryGapRatio: 0.55,
              },
            ]}
            colors={[chartColors[0]]}
            series={[{ data: membershipsByCategory.values, label: "Memberships" }]}
          />
        </Paper>
        <Paper className="dashboard-chart">
          <Typography variant="h6">Memberships by status</Typography>
          {data.memberships.length === 0 ? (
            <p className="dashboard-empty">No memberships yet.</p>
          ) : (
            <PieChart
              height={220}
              colors={statusColors}
              series={[
                {
                  data: membershipsByStatus.labels.map((label, index) => ({
                    id: index,
                    value: membershipsByStatus.values[index] ?? 0,
                    label,
                  })),
                },
              ]}
            />
          )}
        </Paper>
        <Paper className="dashboard-chart">
          <Typography variant="h6">Facilities by type</Typography>
          <BarChart
            height={220}
            xAxis={[
              {
                data: facilitiesByType.labels,
                scaleType: "band",
                categoryGapRatio: 0.45,
              },
            ]}
            colors={[chartColors[2]]}
            series={[{ data: facilitiesByType.values, label: "Facilities" }]}
          />
        </Paper>
        <Paper className="dashboard-chart">
          <Typography variant="h6">Memberships started</Typography>
          <LineChart
            height={220}
            xAxis={[{ data: membershipsByDay.labels, scaleType: "point" }]}
            colors={[chartColors[1]]}
            series={[{ data: membershipsByDay.values, label: "Started", area: true }]}
          />
        </Paper>
      </Box>
    </section>
  )
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Paper className="dashboard-stat">
      <Stack spacing={0.5} sx={{ alignItems: "center" }}>
        <Typography color="text.secondary">{label}</Typography>
        <Typography variant="h4">{value}</Typography>
      </Stack>
    </Paper>
  )
}

function countByOptions(values: string[], options: { value: string; label: string }[]) {
  return {
    labels: options.map((option) => option.label),
    values: options.map((option) => values.filter((value) => value === option.value).length),
  }
}

function countByDay(dates: string[]) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - (6 - index))
    return date
  })

  return {
    labels: days.map((day) => day.toLocaleDateString("en-US", { month: "short", day: "numeric" })),
    values: days.map((day) => {
      const key = toDateKey(day)
      return dates.filter((value) => value === key).length
    }),
  }
}

function toDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}
