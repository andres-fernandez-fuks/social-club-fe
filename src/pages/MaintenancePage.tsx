import { useCallback, useState } from "react"
import {
  Alert,
  Button,
  IconButton,
  Link,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
} from "@mui/material"
import MoreHoriz from "@mui/icons-material/MoreHoriz"
import Add from "@mui/icons-material/Add"
import { Link as RouterLink } from "react-router"
import { maintenance, taskTypes, priorities, statuses, type Task } from "../api/maintenance.ts"
import { listAll } from "../api/listAll.ts"
import { facilitiesService } from "../api/facilities.ts"
import { personsService } from "../api/persons.ts"
import { listStaff } from "../api/staff.ts"
import { personName } from "../club/options.ts"
import { formatPriceInstant } from "../club/prices.ts"
import { SoftChip } from "../components/SoftChip.tsx"
import { TablePager } from "../components/TablePager.tsx"
import { useServerPage } from "../library/pagination.ts"
import { useAsyncLoad } from "../library/useAsyncLoad.ts"
import { TaskDialog, type TaskAction } from "./TaskDialog.tsx"

async function lookups(signal: AbortSignal) {
  const [facilities, people, staff] = await Promise.all([
    listAll(facilitiesService.list, signal),
    listAll(personsService.list, signal),
    listAll(listStaff, signal),
  ])
  const names = new Map(people.map((p) => [p.id, personName(p)]))
  return {
    facilities,
    employees: staff.map((s) => ({
      id: s.id,
      active: s.active,
      personName: names.get(s.person_id),
      name: (names.get(s.person_id) ?? "Person " + s.person_id) + " · " + s.employee_number,
    })),
  }
}
const defaults = {
  status: "open",
  facility: "",
  staff: "",
  priority: "",
  type: "",
  sort: "scheduled_at",
}
const columns = [
  ["title", "Task"],
  ["maintenance_type", "Type"],
  ["facility_id", "Facility"],
  ["priority", "Priority"],
  ["staff_id", "Assigned to"],
  ["scheduled_at", "Scheduled"],
  ["status", "Status"],
]
const priorityTone = { low: "slate", medium: "sky", high: "amber", critical: "rose" } as const
const statusTone = {
  pending: "amber",
  scheduled: "violet",
  in_progress: "mint",
  completed: "sky",
  cancelled: "slate",
} as const
function label(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ")
}
function actions(task: Task): TaskAction[] {
  if (task.status === "completed" || task.status === "cancelled") return ["Correct cost or notes"]
  const options: TaskAction[] = ["Edit task"]
  if (task.blocks_facility) options.push("Review bookings")
  if (task.status === "in_progress") options.push("Complete task")
  else {
    if (task.status === "scheduled") options.push("Unschedule")
    options.push("Start work")
  }
  return [...options, "Cancel task"]
}

export function MaintenancePage() {
  const [filters, setFilters] = useState(defaults)
  const [revision, refresh] = useState(0)
  const [dialog, setDialog] = useState<{ action: TaskAction; task?: Task } | null>(null)
  const [menu, setMenu] = useState<{ anchor: HTMLElement; task: Task } | null>(null)
  const { data, loading, error, reload } = useAsyncLoad(
    lookups,
    { facilities: [], employees: [] },
    "Could not load facilities and employees",
  )
  const change = (patch: Partial<typeof defaults>) => setFilters({ ...filters, ...patch })
  const select = (
    title: string,
    key: Exclude<keyof typeof defaults, "sort">,
    options: readonly string[] | { id: number; name: string }[],
  ) => (
    <TextField
      key={key}
      label={title}
      size="small"
      select
      slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
      value={filters[key]}
      onChange={(e) => change({ [key]: e.target.value })}
      sx={{ flex: 1, minWidth: 130 }}
    >
      <option value="">All</option>
      {options.map((o) =>
        typeof o === "string" ? (
          <option key={o} value={o}>
            {label(o)}
          </option>
        ) : (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ),
      )}
    </TextField>
  )
  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
        <Typography component="h1" variant="h4">
          Maintenance
        </Typography>
        <Button
          variant="contained"
          disabled={loading || !!error}
          startIcon={<Add />}
          onClick={() => setDialog({ action: "New task" })}
        >
          New task
        </Button>
      </Stack>
      <Stack direction="row" spacing={1.5}>
        {select("Status", "status", ["open", ...statuses])}
        {select("Facility", "facility", data.facilities)}
        {select("Type", "type", taskTypes)}
        {select("Priority", "priority", priorities)}
        {select("Assigned to", "staff", data.employees)}
        <Button onClick={() => setFilters(defaults)}>Reset</Button>
      </Stack>
      {error && (
        <Alert severity="error" action={<Button onClick={reload}>Retry</Button>}>
          {error}
        </Alert>
      )}
      <TaskTable
        key={JSON.stringify([filters, revision])}
        filters={filters}
        sort={(sort) => change({ sort })}
        render={(task) => {
          const facility = data.facilities.find((f) => f.id === task.facility_id)
          const employee = data.employees.find((s) => s.id === task.staff_id)
          return (
            <TableRow key={task.id}>
              <TableCell sx={{ overflowWrap: "anywhere", maxWidth: 260 }}>
                <Link
                  component="button"
                  color="inherit"
                  onClick={() => setDialog({ task, action: "Task details" })}
                >
                  {task.title}
                </Link>
              </TableCell>
              <TableCell>{label(task.maintenance_type)}</TableCell>
              <TableCell>
                {task.facility_id ? (
                  <Link
                    component={RouterLink}
                    color="inherit"
                    to={"/admin/facilities/" + task.facility_id}
                  >
                    {facility?.name ?? "Facility " + task.facility_id}
                  </Link>
                ) : (
                  "General"
                )}
                {task.blocks_facility &&
                  task.status !== "completed" &&
                  task.status !== "cancelled" && (
                    <Typography variant="caption" sx={{ display: "block" }} color="warning.main">
                      {task.status === "in_progress" ? "Blocking now" : "Blocks on start"}
                    </Typography>
                  )}
              </TableCell>
              <TableCell>
                <SoftChip tone={priorityTone[task.priority]} label={label(task.priority)} />
              </TableCell>
              <TableCell>
                {task.staff_id
                  ? (employee?.personName ?? "Employee " + task.staff_id)
                  : "Unassigned"}
              </TableCell>
              <TableCell>
                {task.scheduled_at ? formatPriceInstant(task.scheduled_at) : "—"}
              </TableCell>
              <TableCell>
                <SoftChip tone={statusTone[task.status]} label={label(task.status)} />
              </TableCell>
              <TableCell>
                <IconButton
                  disabled={loading || !!error}
                  aria-label={"Actions for " + task.title}
                  onClick={(e) => setMenu({ task, anchor: e.currentTarget })}
                >
                  <MoreHoriz />
                </IconButton>
              </TableCell>
            </TableRow>
          )
        }}
      />
      <Menu open={!!menu} anchorEl={menu?.anchor} onClose={() => setMenu(null)}>
        {menu &&
          actions(menu.task).map((action) => (
            <MenuItem
              key={action}
              onClick={() => {
                setDialog({ task: menu.task, action })
                setMenu(null)
              }}
            >
              {action}
            </MenuItem>
          ))}
      </Menu>
      {dialog && (
        <TaskDialog
          {...dialog}
          {...data}
          close={() => setDialog(null)}
          saved={() => {
            setDialog(null)
            refresh((n) => n + 1)
            reload()
          }}
        />
      )}
    </Stack>
  )
}

function TaskTable({
  filters,
  sort,
  render,
}: {
  filters: typeof defaults
  sort: (sort: string) => void
  render: (task: Task) => React.ReactNode
}) {
  const load = useCallback(
    (params: import("../api/types.ts").PageParams, signal: AbortSignal) =>
      maintenance.list(
        {
          ...params,
          ...(filters.status === "open"
            ? { status__ne: "cancelled", completed_at__isnull: true }
            : { status: filters.status || undefined }),
          priority: filters.priority || undefined,
          facility_id: filters.facility || undefined,
          staff_id: filters.staff || undefined,
          maintenance_type: filters.type || undefined,
          sort: [
            filters.sort,
            ...(filters.sort.replace("-", "") === "scheduled_at" ? ["-priority"] : []),
            filters.sort.startsWith("-") ? "-id" : "id",
          ].join(","),
        },
        signal,
      ),
    [filters],
  )
  const { rows, loading, error, reload, pagination } = useServerPage(
    load,
    "Could not load maintenance tasks",
  )
  if (error)
    return (
      <Alert severity="error" action={<Button onClick={reload}>Retry</Button>}>
        {error}
      </Alert>
    )
  return (
    <TableContainer component={Paper}>
      <Table aria-label="Maintenance tasks">
        <TableHead>
          <TableRow>
            {columns.map(([field, title]) => (
              <TableCell key={field}>
                <TableSortLabel
                  active={filters.sort.replace("-", "") === field}
                  direction={filters.sort === "-" + field ? "desc" : "asc"}
                  onClick={() => sort(filters.sort === field ? "-" + field : field)}
                >
                  {title}
                </TableSortLabel>
              </TableCell>
            ))}
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map(render)}
          {!rows.length && (
            <TableRow>
              <TableCell colSpan={columns.length + 1}>
                {loading ? "Loading…" : "No tasks match these filters."}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <TablePager {...pagination} />
    </TableContainer>
  )
}
