import { useState } from "react"
import {
  Alert,
  Box,
  Button,
  Chip,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material"
import { useTheme } from "@mui/material/styles"
import { PieChart } from "@mui/x-charts/PieChart"
import { listAll } from "../api/listAll.ts"
import { personsService } from "../api/persons.ts"
import { listStaff, type StaffPeriod } from "../api/staff.ts"
import { personName } from "../club/options.ts"
import { formatPriceAmount } from "../club/prices.ts"
import { clubToday } from "../club/schedule.ts"
import { TablePager } from "../components/TablePager.tsx"
import { useTablePage } from "../library/pagination.ts"
import { useAsyncLoad } from "../library/useAsyncLoad.ts"

async function loadStaff(signal: AbortSignal) {
  const [periods, people] = await Promise.all([
    listAll(listStaff, signal),
    listAll(personsService.list, signal),
  ])
  const names = new Map(people.map((p) => [p.id, personName(p)]))
  const today = clubToday()
  return periods
    .map((p) => ({
      ...p,
      name: names.get(p.person_id) ?? "Person " + p.person_id,
      status: p.active ? "Active" : p.started_on > today ? "Upcoming" : "Former",
    }))
    .sort((a, b) => a.name.localeCompare(b.name) || b.started_on.localeCompare(a.started_on))
}

function label(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", "-")
}

function counts(rows: StaffPeriod[], key: "job_type" | "employment_type") {
  const totals = new Map<string, number>()
  for (const row of rows) totals.set(row[key], (totals.get(row[key]) ?? 0) + 1)
  return Array.from(totals, ([id, value]) => ({ id, label: label(id), value })).sort(
    (a, b) => b.value - a.value,
  )
}

function StaffCharts({ active }: { active: StaffPeriod[] }) {
  const theme = useTheme()
  const chart = theme.vars?.palette.chart ?? theme.palette.chart
  const jobs = counts(active, "job_type")
  const types = counts(active, "employment_type")
  const colors = [chart[1], chart[2], chart[3], chart[4]]
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 2 }}>
      <Stack component={Paper} spacing={1} sx={{ p: 2 }}>
        <Typography variant="h6">Active staff by role</Typography>
        {jobs.map((job) => (
          <Box
            key={job.id}
            sx={{
              display: "grid",
              gridTemplateColumns: "135px 1fr 40px",
              alignItems: "center",
              gap: 1,
            }}
          >
            <Typography variant="body2">{job.label}</Typography>
            <Box
              sx={{
                height: 10,
                borderRadius: 1,
                bgcolor: chart[1],
                width: (100 * job.value) / jobs[0].value + "%",
              }}
            />
            <Typography align="right">{job.value}</Typography>
          </Box>
        ))}
      </Stack>
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6">Active staff by employment type</Typography>
        <PieChart
          height={200}
          colors={colors}
          series={[
            {
              innerRadius: 52,
              data: types.map((t) => ({ ...t, label: t.label + " (" + t.value + ")" })),
            },
          ]}
        />
      </Paper>
    </Box>
  )
}

export function StaffPage() {
  const { data, loading, error, reload } = useAsyncLoad(loadStaff, [], "Could not load staff")
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("Active")
  const active = data.filter((p) => p.active)
  const term = search.trim().toLowerCase()
  const rows = data.filter(
    (p) =>
      (status === "All" || status === p.status) &&
      [p.name, p.employee_number, p.job_type].some((v) => v.toLowerCase().includes(term)),
  )
  const page = useTablePage(rows, JSON.stringify([status, term]))
  return (
    <Stack spacing={2}>
      <Box>
        <Typography component="h1" variant="h4">
          Staff
        </Typography>
        {!loading && !error && (
          <Typography>
            {active.length} active staff · {data.length} employment periods
          </Typography>
        )}
      </Box>
      {loading ? (
        <LinearProgress />
      ) : error ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={reload}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      ) : !data.length ? (
        <Alert severity="info">No staff records yet.</Alert>
      ) : (
        <>
          {active.length > 0 && <StaffCharts active={active} />}
          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            <Typography variant="h6" sx={{ flexGrow: 1 }}>
              Employees
            </Typography>
            <TextField
              size="small"
              type="search"
              label="Name, employee number or role"
              sx={{ width: 310 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <TextField
              size="small"
              select
              label="Status"
              slotProps={{ select: { native: true } }}
              sx={{ minWidth: 150 }}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {["All", "Active", "Former", "Upcoming"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </TextField>
          </Stack>
          <TableContainer component={Paper}>
            <Table aria-label="Employees">
              <TableHead>
                <TableRow>
                  {["Employee", "Role", "Employment", "Status", "Start date", "End date"].map(
                    (h) => (
                      <TableCell key={h}>{h}</TableCell>
                    ),
                  )}
                  <TableCell align="right">Gross monthly salary</TableCell>
                  <TableCell>Notes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!rows.length && (
                  <TableRow>
                    <TableCell colSpan={8}>No employment periods match these filters.</TableCell>
                  </TableRow>
                )}
                {page.rows.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      {p.name}
                      <Typography variant="body2" color="text.secondary">
                        {p.employee_number}
                      </Typography>
                    </TableCell>
                    <TableCell>{label(p.job_type)}</TableCell>
                    <TableCell>{label(p.employment_type)}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={p.status}
                        color={p.active ? "success" : "default"}
                      />
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{p.started_on}</TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{p.ended_on ?? "—"}</TableCell>
                    <TableCell align="right">{formatPriceAmount(p.monthly_salary)}</TableCell>
                    <TableCell sx={{ maxWidth: 300, overflowWrap: "anywhere" }}>
                      {p.notes || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePager {...page.pagination} />
          </TableContainer>
        </>
      )}
    </Stack>
  )
}
