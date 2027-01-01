import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import "@testing-library/jest-dom/vitest"
import { ThemeProvider } from "@mui/material/styles"
import { MemoryRouter } from "react-router"
import { afterEach, expect, test, vi } from "vitest"
import { theme } from "../theme.ts"
import { AppRoutes } from "./router.tsx"
import type { Task } from "../api/maintenance.ts"

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

function setup(overrides: Partial<Task> = {}, path = "/admin/maintenance", failImpact = false) {
  const requests: URL[] = []
  const writes: { method: string; body: unknown }[] = []
  const task: Task = {
    id: 7,
    title: "Replace net",
    maintenance_type: "corrective",
    status: "pending",
    priority: "high",
    facility_id: 1,
    blocks_facility: true,
    staff_id: null,
    scheduled_at: null,
    started_at: null,
    completed_at: null,
    estimated_cost: "500.00",
    actual_cost: null,
    description: null,
    notes: null,
    ...overrides,
  }
  const fetchMock = vi.fn(async (input: URL, options: RequestInit) => {
    const url = new URL(input)
    requests.push(url)
    if (url.pathname === "/api/v1/auth/csrf") return Response.json({ csrf_token: "token" })
    if (options.method === "PATCH" || options.method === "POST") {
      writes.push({ method: options.method, body: JSON.parse(options.body as string) })
      return Response.json(task)
    }
    switch (url.pathname) {
      case "/api/v1/maintenance/":
        return Response.json([task])
      case "/api/v1/facilities/":
        return Response.json([
          {
            id: 1,
            name: "Tennis 1",
            status: "maintenance",
            parent_id: null,
            facility_type: "tennis",
            capacity: 4,
            slot_minutes: 60,
          },
        ])
      case "/api/v1/staff/":
        return Response.json([
          { id: 3, active: true, person_id: 2, employee_number: "E3" },
          { id: 4, active: false, person_id: 2, employee_number: "E4" },
        ])
      case "/api/v1/persons/":
        return Response.json([{ id: 2, first_name: "Ana", last_name: "Perez" }])
      case "/api/v1/maintenance/7/bookings":
      case "/api/v1/bookings/":
        if (failImpact) return new Response(null, { status: 500 })
        return Response.json([
          {
            id: 8,
            person: { first_name: "Pat", last_name: "Smith" },
            status: "confirmed",
            start_at: "2027-01-01T12:00:00Z",
            end_at: "2027-01-01T13:00:00Z",
          },
        ])
      default:
        throw new Error(url.pathname)
    }
  })
  vi.stubGlobal("fetch", fetchMock)
  render(
    <ThemeProvider theme={theme} defaultMode="dark" noSsr>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>,
  )
  return { requests, writes }
}
async function choose(action: string) {
  const menu = await screen.findByRole("button", { name: "Actions for Replace net" })
  await waitFor(() => expect(menu).toBeEnabled())
  fireEvent.click(menu)
  fireEvent.click(await screen.findByRole("menuitem", { name: action }))
  return within(await screen.findByRole("dialog"))
}
test("the assignee cell shows only the employee name", async () => {
  setup({ staff_id: 3 })
  expect(await screen.findByRole("cell", { name: "Ana Perez" })).toBeInTheDocument()
})

test("maintenance type has its own sortable column", async () => {
  const { requests } = setup()
  expect(await screen.findByRole("cell", { name: "Corrective" })).toBeInTheDocument()
  fireEvent.click(screen.getByRole("button", { name: "Type" }))
  await waitFor(() =>
    expect(requests.some((url) => url.searchParams.get("sort") === "maintenance_type,id")).toBe(
      true,
    ),
  )
})

test("open tasks use server filters and show booking impact before starting", async () => {
  const { requests, writes } = setup()
  const dialog = await choose("Start work")
  const list = requests.find((r) => r.pathname === "/api/v1/maintenance/")!
  expect(Object.fromEntries(list.searchParams)).toMatchObject({
    page_size: "20",
    sort: "scheduled_at,-priority,id",
    status__ne: "cancelled",
    completed_at__isnull: "true",
  })
  expect(await dialog.findByText("Pat Smith")).toBeInTheDocument()
  expect(requests.some((r) => r.pathname === "/api/v1/maintenance/7/bookings")).toBe(true)
  expect(writes).toHaveLength(0)
  fireEvent.click(dialog.getByRole("button", { name: "Start work" }))
  await waitFor(() =>
    expect(writes).toEqual([{ method: "PATCH", body: { status: "in_progress" } }]),
  )
})
test("failed early-start review prevents blocking a facility without checking bookings", async () => {
  const { requests, writes } = setup(
    { status: "scheduled", scheduled_at: "2099-01-01T12:00:00Z" },
    "/admin/maintenance",
    true,
  )
  const dialog = await choose("Start work")

  expect(await dialog.findByRole("button", { name: "Retry" })).toBeInTheDocument()
  expect(dialog.getByRole("button", { name: "Start work" })).toBeDisabled()
  const check = requests.find((r) => r.pathname === "/api/v1/bookings/")!
  expect(check.searchParams.get("facility_id")).toBe("1")
  expect(check.searchParams.get("status__ne")).toBe("cancelled")
  expect(check.searchParams.has("end_at__gt")).toBe(true)
  expect(writes).toHaveLength(0)
})
test("new scheduled work uses club time and active staff only", async () => {
  const { writes } = setup()
  const create = await screen.findByRole("button", { name: "New task" })
  await waitFor(() => expect(create).toBeEnabled())
  fireEvent.click(create)
  const dialog = within(await screen.findByRole("dialog"))
  const fill = (label: RegExp, value: string) =>
    fireEvent.change(dialog.getByLabelText(label), { target: { value } })
  fill(/^Title/, "Inspect roof")
  fill(/^Type/, "inspection")
  expect(dialog.queryByText(/E4/)).toBeNull()
  fill(/^Assigned employee/, "3")
  expect(dialog.getByRole("checkbox", { name: /Block new bookings/ })).toBeDisabled()
  fireEvent.click(dialog.getByRole("checkbox", { name: "Schedule this task" }))
  fill(/^Scheduled start/, "2027-01-15T08:30")
  fireEvent.click(dialog.getByRole("button", { name: "Create task" }))
  await waitFor(() =>
    expect(writes[0]).toMatchObject({
      method: "POST",
      body: {
        title: "Inspect roof",
        staff_id: 3,
        maintenance_type: "inspection",
        facility_id: null,
        status: "scheduled",
        scheduled_at: "2027-01-15T08:30:00-03:00",
      },
    }),
  )
})
test("an assignment edit only patches the staff id", async () => {
  const { writes } = setup()
  const dialog = await choose("Edit task")
  fireEvent.change(dialog.getByLabelText("Assigned employee"), { target: { value: "3" } })
  fireEvent.click(dialog.getByRole("button", { name: "Save changes" }))
  await waitFor(() => expect(writes).toEqual([{ method: "PATCH", body: { staff_id: 3 } }]))
})

test.each([
  ["Unschedule", "scheduled", { status: "pending", scheduled_at: null }],
  ["Complete task", "in_progress", { status: "completed", actual_cost: null, notes: null }],
  ["Cancel task", "pending", { status: "cancelled" }],
] as const)("%s sends the corresponding transition", async (action, status, body) => {
  const { writes } = setup({ status })
  const dialog = await choose(action)
  fireEvent.click(dialog.getByRole("button", { name: action }))
  await waitFor(() => expect(writes).toEqual([{ method: "PATCH", body }]))
})

test("closed work permits only actual costs and notes", async () => {
  const { writes } = setup({ status: "completed" })
  const dialog = await choose("Correct cost or notes")
  fireEvent.change(dialog.getByLabelText(/Actual cost/), { target: { value: "123.45" } })
  fireEvent.click(dialog.getByRole("button", { name: "Save changes" }))
  await waitFor(() =>
    expect(writes).toEqual([{ method: "PATCH", body: { actual_cost: "123.45", notes: null } }]),
  )
})
test("editing a facility leaves its effective maintenance status out of the patch", async () => {
  const { writes } = setup({}, "/admin/facilities")
  fireEvent.click(await screen.findByRole("button", { name: "Edit facility" }))
  fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: "Court A" } })
  fireEvent.click(screen.getByRole("button", { name: "Save" }))
  await waitFor(() =>
    expect(writes[0]).toMatchObject({ method: "PATCH", body: { name: "Court A" } }),
  )
  expect(writes[0].body).not.toHaveProperty("status")
})
