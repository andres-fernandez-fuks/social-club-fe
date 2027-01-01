import { useCallback, useState, type FormEvent } from "react"
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TextField,
  Typography,
} from "@mui/material"
import {
  maintenance,
  priorities,
  taskTypes,
  type Task,
  type TaskWrite,
} from "../api/maintenance.ts"
import type { PageParams } from "../api/types.ts"
import {
  clubDateTimeLocalToIso,
  clubDateTimeLocalValue,
  formatPriceAmount,
  formatPriceInstant,
} from "../club/prices.ts"
import { personName } from "../club/options.ts"
import { BookingStatusChip } from "../components/BookingStatusChip.tsx"
import { TablePager } from "../components/TablePager.tsx"
import { useServerPage } from "../library/pagination.ts"

export type TaskAction =
  | "New task"
  | "Edit task"
  | "Task details"
  | "Correct cost or notes"
  | "Review bookings"
  | "Start work"
  | "Complete task"
  | "Unschedule"
  | "Cancel task"
type Option = { id: number; name: string }
type Props = {
  task?: Task
  action: TaskAction
  facilities: Option[]
  employees: (Option & { active: boolean })[]
  close: () => void
  saved: () => void
}
function money(value: string | null) {
  return value === null ? "Not recorded" : formatPriceAmount(value)
}
function costField(name: string, label: string, value?: string | null) {
  return (
    <TextField
      name={name}
      type="number"
      label={label}
      defaultValue={value ?? ""}
      slotProps={{ htmlInput: { min: 0, max: 9999999999.99, step: 0.01 } }}
    />
  )
}
export function TaskDialog({ task, action, facilities, employees, close, saved }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [facility, setFacility] = useState(String(task?.facility_id ?? ""))
  const [blocks, setBlocks] = useState(task?.blocks_facility ?? false)
  const [scheduled, setScheduled] = useState(task?.status === "scheduled")
  const editing = action === "New task" || action === "Edit task"
  const correcting = action === "Correct cost or notes"
  const completing = action === "Complete task"
  const readOnly = action === "Task details" || action === "Review bookings"
  const working = task?.status === "in_progress"
  const starting = action === "Start work"
  const review =
    !!task &&
    (action === "Review bookings" ||
      (starting && blocks) ||
      (editing && working && blocks && !task.blocks_facility))
  const [ready, setReady] = useState(false)
  const date = task?.scheduled_at ? clubDateTimeLocalValue(new Date(task.scheduled_at)) : ""
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || readOnly || (review && !ready)) return
    const form = new FormData(event.currentTarget)
    const text = (key: string) => (form.get(key) as string | null)?.trim() || null
    setBusy(true)
    setError("")
    try {
      if (editing) {
        const title = text("title")
        if (!title) throw new Error("Enter a task title.")
        const local = text("scheduled_at")
        const body: TaskWrite = {
          title,
          description: text("description"),
          maintenance_type: form.get("maintenance_type") as Task["maintenance_type"],
          priority: form.get("priority") as Task["priority"],
          staff_id: Number(text("staff_id")) || null,
          facility_id: Number(facility) || null,
          blocks_facility: blocks,
          estimated_cost: text("estimated_cost"),
          actual_cost: text("actual_cost"),
          notes: text("notes"),
          status: working ? "in_progress" : scheduled ? "scheduled" : "pending",
          scheduled_at: working
            ? task.scheduled_at
            : scheduled && local
              ? local === date
                ? (task?.scheduled_at ?? null)
                : clubDateTimeLocalToIso(local)
              : null,
        }
        if (task) {
          const changes = Object.fromEntries(
            Object.entries(body).filter(([key, value]) => task[key as keyof TaskWrite] !== value),
          )
          await maintenance.patch(task.id, changes)
        } else await maintenance.create(body)
      } else if (task) {
        if (completing || correcting)
          await maintenance.patch(task.id, {
            actual_cost: text("actual_cost"),
            notes: text("notes"),
            ...(completing ? { status: "completed" as const } : {}),
          })
        else if (starting) await maintenance.patch(task.id, { status: "in_progress" })
        else if (action === "Unschedule")
          await maintenance.patch(task.id, { status: "pending", scheduled_at: null })
        else if (action === "Cancel task") await maintenance.patch(task.id, { status: "cancelled" })
      }
      saved()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save this task.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open
      fullWidth
      maxWidth={review ? "md" : "sm"}
      onClose={busy ? undefined : close}
      aria-labelledby="task-title"
    >
      <Box
        component="form"
        onSubmit={submit}
        sx={{ display: "flex", flexDirection: "column", minHeight: 0 }}
      >
        <DialogTitle id="task-title">{action}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {task && !editing && (
              <Box>
                <Typography variant="h6" sx={{ overflowWrap: "anywhere" }}>
                  {task.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {task.facility_id
                    ? (facilities.find((f) => f.id === task.facility_id)?.name ??
                      "Facility " + task.facility_id)
                    : "General club work"}
                  {" · "}
                  {task.staff_id
                    ? (employees.find((s) => s.id === task.staff_id)?.name ??
                      "Employee " + task.staff_id)
                    : "Unassigned"}
                </Typography>
              </Box>
            )}
            {action === "Task details" && task && (
              <Stack spacing={1} sx={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>
                <Typography>{task.description || "No description"}</Typography>
                <Typography>Estimated cost · {money(task.estimated_cost)}</Typography>
                <Typography>Actual cost · {money(task.actual_cost)}</Typography>
                {task.scheduled_at && (
                  <Typography>Scheduled · {formatPriceInstant(task.scheduled_at)}</Typography>
                )}
                {task.started_at && (
                  <Typography>Started · {formatPriceInstant(task.started_at)}</Typography>
                )}
                {task.completed_at && (
                  <Typography>Completed · {formatPriceInstant(task.completed_at)}</Typography>
                )}
                <Typography>Notes · {task.notes || "None"}</Typography>
              </Stack>
            )}
            {editing && (
              <>
                <TextField
                  name="title"
                  label="Title"
                  required
                  defaultValue={task?.title}
                  slotProps={{ htmlInput: { maxLength: 160 } }}
                />
                <Stack direction="row" spacing={2}>
                  <TextField
                    fullWidth
                    select
                    required
                    label="Type"
                    name="maintenance_type"
                    defaultValue={task?.maintenance_type ?? ""}
                    slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
                  >
                    <option value="">Choose type</option>
                    {taskTypes.map((t) => (
                      <option key={t} value={t}>
                        {t[0].toUpperCase() + t.slice(1)}
                      </option>
                    ))}
                  </TextField>
                  <TextField
                    fullWidth
                    select
                    name="priority"
                    label="Priority"
                    defaultValue={task?.priority ?? "medium"}
                    slotProps={{ select: { native: true } }}
                  >
                    {priorities.map((t) => (
                      <option key={t} value={t}>
                        {t[0].toUpperCase() + t.slice(1)}
                      </option>
                    ))}
                  </TextField>
                </Stack>
                <TextField
                  name="description"
                  label="Description"
                  multiline
                  minRows={2}
                  defaultValue={task?.description ?? ""}
                />
                <TextField
                  select
                  label="Facility"
                  disabled={working}
                  value={facility}
                  onChange={(e) => {
                    setFacility(e.target.value)
                    if (!e.target.value) setBlocks(false)
                  }}
                  slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
                >
                  <option value="">General club work</option>
                  {facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </TextField>
                <TextField
                  select
                  name="staff_id"
                  label="Assigned employee"
                  defaultValue={task?.staff_id ?? ""}
                  slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
                >
                  <option value="">Unassigned</option>
                  {employees
                    .filter((s) => s.active || s.id === task?.staff_id)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                        {!s.active ? " (inactive)" : ""}
                      </option>
                    ))}
                </TextField>
                <FormControlLabel
                  control={
                    <Checkbox
                      disabled={!facility}
                      checked={blocks}
                      onChange={(e) => setBlocks(e.target.checked)}
                    />
                  }
                  label="Block new bookings while work is in progress"
                />
                {!working && (
                  <>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={scheduled}
                          onChange={(e) => setScheduled(e.target.checked)}
                        />
                      }
                      label="Schedule this task"
                    />
                    {scheduled && (
                      <TextField
                        name="scheduled_at"
                        type="datetime-local"
                        label="Scheduled start"
                        slotProps={{ inputLabel: { shrink: true } }}
                        required
                        defaultValue={date}
                        helperText="Buenos Aires time. Work starts only when you select Start work."
                      />
                    )}
                  </>
                )}
                {costField("estimated_cost", "Estimated cost ($)", task?.estimated_cost)}
              </>
            )}
            {(editing || correcting || completing) && (
              <>
                {costField("actual_cost", "Actual cost ($)", task?.actual_cost)}
                {completing && (
                  <Alert severity="info">
                    Only recorded actual costs appear in financial reports. You can add the cost
                    later.
                  </Alert>
                )}
                <TextField
                  label="Notes"
                  name="notes"
                  multiline
                  minRows={2}
                  defaultValue={task?.notes ?? ""}
                />
              </>
            )}
            {action === "Cancel task" && (
              <Typography>
                Cancel this task? It will stay in the history and cannot be reopened.
              </Typography>
            )}
            {action === "Unschedule" && (
              <Typography>Clear the scheduled start and return this task to Pending?</Typography>
            )}
            {starting && (
              <Alert severity={blocks ? "warning" : "info"}>
                {blocks
                  ? "Starting now blocks new bookings. Existing reservations will remain in place."
                  : "Start work now? This task will not block new bookings."}
              </Alert>
            )}
            {review && task && (
              <BookingReview task={task} immediate={starting || editing} ready={setReady} />
            )}
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={close} disabled={busy}>
            {readOnly ? "Close" : "Back"}
          </Button>
          {!readOnly && (
            <Button
              type="submit"
              variant="contained"
              color={action === "Cancel task" ? "error" : "primary"}
              disabled={review && !ready}
              loading={busy}
            >
              {editing || correcting ? (task ? "Save changes" : "Create task") : action}
            </Button>
          )}
        </DialogActions>
      </Box>
    </Dialog>
  )
}

function BookingReview({
  task,
  immediate,
  ready,
}: {
  task: Task
  immediate: boolean
  ready: (ok: boolean) => void
}) {
  const [now] = useState(() => new Date().toISOString())
  const load = useCallback(
    async (params: PageParams, signal: AbortSignal) => {
      ready(false)
      const early =
        task.status === "scheduled" &&
        task.scheduled_at &&
        Date.parse(task.scheduled_at) > Date.parse(now)
      const result =
        immediate && task.facility_id && (!task.blocks_facility || early)
          ? await maintenance.activeBookings(task.facility_id, now, params, signal)
          : await maintenance.affected(task, params, signal)
      if (!signal.aborted) ready(true)
      return result
    },
    [task, immediate, now, ready],
  )
  const { rows, pagination, loading, error, reload } = useServerPage(
    load,
    "Could not load affected bookings",
  )
  return (
    <Stack spacing={1}>
      <Typography variant="subtitle1">
        Potentially affected bookings ({pagination.count})
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Pending and confirmed bookings are shown for review. There is no planned finish time, so
        later reservations are included.
      </Typography>
      {error ? (
        <Alert severity="error" action={<Button onClick={reload}>Retry</Button>}>
          {error}
        </Alert>
      ) : loading ? (
        <Typography>Checking bookings…</Typography>
      ) : !rows.length ? (
        <Typography>No affected bookings.</Typography>
      ) : (
        <>
          <Table aria-label="Affected bookings">
            <TableHead>
              <TableRow>
                {["Booking", "Person", "Start", "End", "Status"].map((h) => (
                  <TableCell key={h}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((b) => (
                <TableRow key={b.id}>
                  <TableCell>{b.id}</TableCell>
                  <TableCell>{b.person ? personName(b.person) : "Person " + b.person_id}</TableCell>
                  <TableCell>{formatPriceInstant(b.start_at)}</TableCell>
                  <TableCell>{formatPriceInstant(b.end_at)}</TableCell>
                  <TableCell>
                    <BookingStatusChip status={b.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePager {...pagination} />
        </>
      )}
    </Stack>
  )
}
