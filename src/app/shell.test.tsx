import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { ThemeProvider } from "@mui/material/styles"
import { MemoryRouter } from "react-router"
import { afterEach, expect, test, vi } from "vitest"
import "@testing-library/jest-dom/vitest"
import { theme } from "../theme.ts"
import { clubToday, clubWeekBounds, clubWeekDates, formatClubDayHeader } from "../club/schedule.ts"
import { findCurrentRoute } from "./routes.tsx"
import { AppRoutes } from "./router.tsx"

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
})

function renderAt(path: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response("[]", {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "X-Pagination": JSON.stringify({
              total: 0,
              total_pages: 1,
              first_page: 1,
              last_page: 1,
              page: 1,
            }),
          },
        }),
      ),
    ),
  )

  return render(
    <ThemeProvider theme={theme} defaultMode="dark" noSsr>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

test("shell routes the dashboard and unknown paths", async () => {
  const dashboard = renderAt("/")
  expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument()
  expect(document.title).toBe("Dashboard · Admin")

  fireEvent.click(screen.getByRole("link", { name: "Dashboard" }))
  expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument()
  dashboard.unmount()

  renderAt("/missing")
  expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument()
  expect(document.title).toBe("Page not found · Admin")
})

test("sidebar groups expand independently and remember manual choices", async () => {
  const view = renderAt("/admin/dashboard")
  const people = screen.getByRole("button", { name: "People" })
  const finances = screen.getByRole("button", { name: "Finances" })
  expect(people).toHaveAttribute("aria-expanded", "false")
  fireEvent.click(people)
  fireEvent.click(finances)
  expect(people).toHaveAttribute("aria-expanded", "true")
  expect(finances).toHaveAttribute("aria-expanded", "true")
  expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute("href", "/admin/earnings")
  expect(screen.getByRole("link", { name: "Pricing" })).toHaveAttribute("href", "/admin/prices")
  fireEvent.click(people)
  view.unmount()
  const restored = renderAt("/admin/dashboard")
  expect(screen.getByRole("button", { name: "People" })).toHaveAttribute("aria-expanded", "false")
  expect(screen.getByRole("button", { name: "Finances" })).toHaveAttribute("aria-expanded", "true")
  restored.unmount()
  renderAt("/admin/persons")
  expect(screen.getByRole("button", { name: "People" })).toHaveAttribute("aria-expanded", "true")
  expect(await screen.findByRole("link", { name: "Persons" })).toHaveAttribute(
    "aria-current",
    "page",
  )
})

test("current route matches a nested dashboard path", () => {
  expect(findCurrentRoute("/admin/dashboard/15")?.path).toBe("/admin/dashboard")
  expect(findCurrentRoute("/admin/persons")?.path).toBe("/admin/persons")
  expect(findCurrentRoute("/admin/other")).toBeUndefined()
})

test("nested dashboard path renders the dashboard", async () => {
  renderAt("/admin/dashboard/15")
  expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument()
  expect(document.title).toBe("Dashboard · Admin")
})

test("Persons requests 20 records at a time and loads page two on demand", async () => {
  const requests: URL[] = []
  vi.stubGlobal("fetch", async (input: URL) => {
    const url = new URL(input)
    requests.push(url)
    const page = Number(url.searchParams.get("page"))
    const rows = Array.from({ length: page === 1 ? 20 : 1 }, (_, i) => {
      const id = (page - 1) * 20 + i + 1
      return { id, first_name: "Person " + id, last_name: "Test" }
    })
    return Response.json(rows, {
      headers: {
        "X-Pagination": JSON.stringify({
          page,
          total: 21,
          total_pages: 2,
          first_page: 1,
          last_page: 2,
        }),
      },
    })
  })
  render(
    <ThemeProvider theme={theme} defaultMode="dark" noSsr>
      <MemoryRouter initialEntries={["/admin/persons"]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>,
  )
  expect(await screen.findByText("Person 20")).toBeInTheDocument()
  expect(requests).toHaveLength(1)
  expect(requests[0].searchParams.get("page_size")).toBe("20")
  fireEvent.click(screen.getByRole("button", { name: "Go to next page" }))
  expect(await screen.findByText("Person 21")).toBeInTheDocument()
  expect(screen.queryByText("Person 20")).not.toBeInTheDocument()
  expect(requests[1].searchParams.get("page_size")).toBe("20")
})

test("persons page renders the club table", async () => {
  renderAt("/admin/persons")
  expect(await screen.findByRole("heading", { name: "Persons" })).toBeInTheDocument()
  expect(screen.getAllByRole("link", { name: "Persons" }).length).toBeGreaterThan(0)
  expect(document.title).toBe("Persons · Admin")
})

test("facility detail path renders the schedule view", async () => {
  const date = clubToday()
  const bounds = clubWeekBounds(date)
  const weekDates = clubWeekDates(date)
  const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url
    if (url.includes("/api/v1/bookings/")) {
      return Promise.resolve(
        new Response(
          JSON.stringify([
            {
              id: 12,
              uuid: "booking-12",
              person_id: 1,
              person: { id: 1, first_name: "Lucía", last_name: "Fernández" },
              facility_id: 1,
              start_at: `${date}T19:00:00-03:00`,
              end_at: `${date}T19:30:00-03:00`,
              status: "confirmed",
              price: "8500.00",
              created_at: "2026-12-29T00:00:00+00:00",
              updated_at: "2026-12-29T00:00:00+00:00",
            },
          ]),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "X-Pagination": JSON.stringify({
                total: 1,
                total_pages: 1,
                first_page: 1,
                last_page: 1,
                page: 1,
              }),
            },
          },
        ),
      )
    }

    if (url.includes("/api/v1/facilities/1")) {
      return Promise.resolve(
        new Response(
          JSON.stringify({
            id: 1,
            uuid: "facility-1",
            name: "Tennis 1",
            facility_type: "tennis",
            status: "available",
            capacity: 4,
            slot_minutes: 30,
            parent_id: null,
            created_at: "2026-12-29T00:00:00+00:00",
            updated_at: "2026-12-29T00:00:00+00:00",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
    }

    return Promise.resolve(
      new Response("[]", {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "X-Pagination": JSON.stringify({
            total: 0,
            total_pages: 1,
            first_page: 1,
            last_page: 1,
            page: 1,
          }),
        },
      }),
    )
  })
  vi.stubGlobal("fetch", fetchMock)

  render(
    <ThemeProvider theme={theme} defaultMode="dark" noSsr>
      <MemoryRouter initialEntries={["/admin/facilities/1"]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>,
  )

  expect(await screen.findByRole("heading", { name: "Tennis 1" })).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Back to facilities" })).toBeInTheDocument()
  expect(await screen.findByRole("img", { name: "Tennis court" })).toBeInTheDocument()
  expect(screen.getByRole("img", { name: "Type" })).toBeInTheDocument()
  expect(screen.getByText("Tennis")).toBeInTheDocument()
  expect(screen.queryByText("Parent")).not.toBeInTheDocument()
  expect(screen.getByRole("heading", { name: "Schedule" })).toBeInTheDocument()
  expect(screen.getByRole("tab", { name: "Today" })).toBeInTheDocument()
  expect(screen.getByRole("tab", { name: "Next 7 days" })).toBeInTheDocument()
  fireEvent.click(screen.getByRole("button", { name: "Go to next page" }))
  expect(await screen.findByText("Lucía Fernández")).toBeInTheDocument()
  expect(document.title).toBe("Facilities · Admin")
  expect(screen.getByText("4 people")).toBeInTheDocument()
  expect(screen.getByRole("img", { name: "Capacity" })).toBeInTheDocument()
  expect(screen.getByRole("img", { name: "Slot duration" })).toBeInTheDocument()
  expect(screen.getByText("30 min")).toBeInTheDocument()

  fireEvent.click(screen.getByRole("tab", { name: "Next 7 days" }))
  for (const weekDate of weekDates) {
    expect(screen.getByText(formatClubDayHeader(weekDate))).toBeInTheDocument()
  }
  expect(screen.queryByText("Lucía Fernández")).not.toBeInTheDocument()
  const weekTable = within(screen.getByRole("table"))
  expect(weekTable.queryByText("Booked")).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole("button", { name: "Go to next page" }))
  expect(weekTable.getByText("Booked")).toBeInTheDocument()
  fireEvent.mouseOver(weekTable.getByText("Booked"))
  expect(await screen.findByRole("tooltip", { name: "Lucía Fernández" })).toBeInTheDocument()

  const bookingUrls = fetchMock.mock.calls
    .map(([input]) =>
      typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
    )
    .filter((url) => url.includes("/api/v1/bookings/"))
  expect(bookingUrls.length).toBeGreaterThan(0)
  expect(bookingUrls[0]).toContain("facility_id=1")
  expect(bookingUrls[0]).toContain(`from=${encodeURIComponent(bounds.from)}`)
  expect(bookingUrls[0]).toContain(`to=${encodeURIComponent(bounds.to)}`)
})

test("sidebar bookings page lists newest bookings with server-side filters", async () => {
  const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url
    if (url.includes("/api/v1/bookings/")) {
      const filtered = url.includes("status=confirmed")
      return Promise.resolve(
        new Response(
          JSON.stringify(
            filtered
              ? [
                  {
                    id: 11,
                    uuid: "booking-11",
                    person_id: 5,
                    person: { id: 5, first_name: "Camila", last_name: "Ruiz" },
                    facility_id: 1,
                    start_at: "2026-12-30T15:00:00+00:00",
                    end_at: "2026-12-30T16:00:00+00:00",
                    status: "confirmed",
                    price: "8500.00",
                    created_at: "2026-12-30T12:08:07+00:00",
                    updated_at: "2026-12-30T12:08:07+00:00",
                  },
                ]
              : [
                  {
                    id: 11,
                    uuid: "booking-11",
                    person_id: 5,
                    person: { id: 5, first_name: "Camila", last_name: "Ruiz" },
                    facility_id: 1,
                    start_at: "2026-12-30T15:00:00+00:00",
                    end_at: "2026-12-30T16:00:00+00:00",
                    status: "confirmed",
                    price: "8500.00",
                    created_at: "2026-12-30T12:08:07+00:00",
                    updated_at: "2026-12-30T12:08:07+00:00",
                  },
                  {
                    id: 10,
                    uuid: "booking-10",
                    person_id: 6,
                    person: { id: 6, first_name: "Noah", last_name: "Bennett" },
                    facility_id: 1,
                    start_at: "2026-12-30T14:00:00+00:00",
                    end_at: "2026-12-30T15:00:00+00:00",
                    status: "pending",
                    price: "0.00",
                    created_at: "2026-12-30T12:08:03+00:00",
                    updated_at: "2026-12-30T12:08:03+00:00",
                  },
                ],
          ),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "X-Pagination": JSON.stringify({
                total: filtered ? 1 : 26,
                total_pages: filtered ? 1 : 2,
                first_page: 1,
                last_page: filtered ? 1 : 2,
                page: url.includes("page=2") ? 2 : 1,
                ...(url.includes("page=2") ? { previous_page: 1 } : { next_page: 2 }),
              }),
            },
          },
        ),
      )
    }

    if (url.includes("/api/v1/persons/")) {
      return Promise.resolve(
        new Response(
          JSON.stringify([
            {
              id: 5,
              uuid: "person-5",
              first_name: "Camila",
              last_name: "Ruiz",
              document_type: "dni",
              document_number: "1",
              date_of_birth: "1990-01-01",
              email: null,
              phone: null,
              created_at: "2026-12-30T00:00:00+00:00",
              updated_at: "2026-12-30T00:00:00+00:00",
            },
            {
              id: 6,
              uuid: "person-6",
              first_name: "Noah",
              last_name: "Bennett",
              document_type: "dni",
              document_number: "2",
              date_of_birth: "1991-01-01",
              email: null,
              phone: null,
              created_at: "2026-12-30T00:00:00+00:00",
              updated_at: "2026-12-30T00:00:00+00:00",
            },
          ]),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "X-Pagination": JSON.stringify({
                total: 2,
                total_pages: 1,
                first_page: 1,
                last_page: 1,
                page: 1,
              }),
            },
          },
        ),
      )
    }

    if (url.includes("/api/v1/facilities/")) {
      return Promise.resolve(
        new Response(
          JSON.stringify([
            {
              id: 1,
              uuid: "facility-1",
              name: "Tennis 1",
              facility_type: "tennis",
              status: "available",
              capacity: 4,
              slot_minutes: 60,
              parent_id: null,
              created_at: "2026-12-29T00:00:00+00:00",
              updated_at: "2026-12-29T00:00:00+00:00",
            },
          ]),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "X-Pagination": JSON.stringify({
                total: 1,
                total_pages: 1,
                first_page: 1,
                last_page: 1,
                page: 1,
              }),
            },
          },
        ),
      )
    }

    return Promise.resolve(
      new Response("[]", {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "X-Pagination": JSON.stringify({
            total: 0,
            total_pages: 1,
            first_page: 1,
            last_page: 1,
            page: 1,
          }),
        },
      }),
    )
  })
  vi.stubGlobal("fetch", fetchMock)

  render(
    <ThemeProvider theme={theme} defaultMode="dark" noSsr>
      <MemoryRouter initialEntries={["/admin/dashboard"]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>,
  )

  expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument()
  expect(screen.queryByRole("tab", { name: "Bookings" })).not.toBeInTheDocument()
  const bookingsLink = screen.getByRole("link", { name: "Bookings" })
  expect(bookingsLink).toHaveAttribute("href", "/admin/bookings")
  fireEvent.click(bookingsLink)
  expect(await screen.findByRole("heading", { name: "Bookings" })).toBeInTheDocument()
  expect(bookingsLink).toHaveAttribute("aria-current", "page")
  expect(await screen.findByRole("cell", { name: "Camila Ruiz" })).toBeInTheDocument()
  expect(screen.getByRole("cell", { name: "Noah Bennett" })).toBeInTheDocument()
  for (const link of screen.getAllByRole("link", { name: "Tennis 1" })) {
    expect(link).toHaveAttribute("href", "/admin/facilities/1")
  }
  expect(screen.getByLabelText("Filter ID")).toBeInTheDocument()
  expect(screen.getByLabelText("Filter person")).toBeInTheDocument()
  expect(screen.getByLabelText("Filter facility")).toBeInTheDocument()
  expect(screen.getByLabelText("Filter start")).toBeInTheDocument()
  expect(screen.getByLabelText("Filter end")).toBeInTheDocument()
  expect(screen.getByLabelText("Filter status")).toBeInTheDocument()
  expect(screen.getByLabelText("Filter price")).toBeInTheDocument()

  const firstBookingUrl = fetchMock.mock.calls
    .map(([input]) =>
      typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
    )
    .find((url) => url.includes("/api/v1/bookings/"))
  expect(firstBookingUrl).toContain("page=1")
  expect(firstBookingUrl).toContain("page_size=20")
  expect(firstBookingUrl).toContain("sort=-start_at")

  fireEvent.click(screen.getByRole("button", { name: "Go to next page" }))
  await waitFor(() => {
    const bookingUrls = fetchMock.mock.calls
      .map(([input]) =>
        typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
      )
      .filter((url) => url.includes("/api/v1/bookings/"))
    expect(bookingUrls.some((url) => url.includes("page=2") && url.includes("page_size=20"))).toBe(
      true,
    )
  })

  fireEvent.change(screen.getByLabelText("Filter status"), { target: { value: "confirmed" } })
  await waitFor(() => {
    const bookingUrls = fetchMock.mock.calls
      .map(([input]) =>
        typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
      )
      .filter((url) => url.includes("/api/v1/bookings/"))
    expect(
      bookingUrls.some(
        (url) =>
          url.includes("status=confirmed") &&
          url.includes("page=1") &&
          url.includes("page_size=20"),
      ),
    ).toBe(true)
  })
  expect(await screen.findByRole("cell", { name: "Camila Ruiz" })).toBeInTheDocument()
  expect(screen.queryByRole("cell", { name: "Noah Bennett" })).not.toBeInTheDocument()
})

test("prices page shows current prices and category history", async () => {
  const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url
    if (url.includes("/api/v1/facility-prices/")) {
      return Promise.resolve(
        new Response(
          JSON.stringify([
            {
              id: 1,
              uuid: "price-1",
              category: "active",
              category_name: "Active",
              facility_type: "tennis",
              amount: "8500.00",
              valid_from: "2020-01-01T00:00:00+00:00",
              valid_to: "2027-01-01T00:00:00+00:00",
              created_at: "2026-12-30T00:00:00+00:00",
              updated_at: "2026-12-30T00:00:00+00:00",
            },
            {
              id: 2,
              uuid: "price-2",
              category: "active",
              category_name: "Active",
              facility_type: "tennis",
              amount: "9000.00",
              valid_from: "2027-01-01T00:00:00+00:00",
              valid_to: null,
              created_at: "2026-12-30T00:00:00+00:00",
              updated_at: "2026-12-30T00:00:00+00:00",
            },
            {
              id: 3,
              uuid: "price-3",
              category: "cadet",
              category_name: "Cadet",
              facility_type: "tennis",
              amount: "5000.00",
              valid_from: "2020-01-01T00:00:00+00:00",
              valid_to: null,
              created_at: "2026-12-30T00:00:00+00:00",
              updated_at: "2026-12-30T00:00:00+00:00",
            },
          ]),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "X-Pagination": JSON.stringify({
                total: 3,
                total_pages: 1,
                first_page: 1,
                last_page: 1,
                page: 1,
              }),
            },
          },
        ),
      )
    }

    return Promise.resolve(
      new Response("[]", {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "X-Pagination": JSON.stringify({
            total: 0,
            total_pages: 1,
            first_page: 1,
            last_page: 1,
            page: 1,
          }),
        },
      }),
    )
  })
  vi.stubGlobal("fetch", fetchMock)

  render(
    <ThemeProvider theme={theme} defaultMode="dark" noSsr>
      <MemoryRouter initialEntries={["/admin/prices"]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>,
  )

  expect(await screen.findByRole("heading", { name: "Pricing" })).toBeInTheDocument()
  expect(screen.getByRole("tab", { name: "All categories" })).toBeInTheDocument()
  expect(await screen.findByText("$ 9,000")).toBeInTheDocument()
  expect(screen.getByText("$ 5,000")).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Update Tennis Active price" })).toBeInTheDocument()
  expect(document.title).toBe("Pricing · Admin")

  fireEvent.click(screen.getByRole("tab", { name: "Active" }))
  expect(screen.getByRole("heading", { name: "Price history" })).toBeInTheDocument()
  expect(screen.getByText("$ 8,500")).toBeInTheDocument()
  expect(screen.getAllByText("$ 9,000").length).toBeGreaterThan(0)
  expect(screen.getByText("Current")).toBeInTheDocument()
})

test("Financials keeps the selected grouping across report tabs", async () => {
  const requests: URL[] = []
  const group = { revenue: "3000.00", bookings: 2, facility_type: "tennis" }
  vi.stubGlobal("fetch", async (input: URL) => {
    const url = new URL(input)
    requests.push(url)
    const period = { period: "2026-12-01", expenses: "4000.00" }
    if (url.pathname === "/api/v1/financials/expenses")
      return Response.json({
        total_expenses: "4000.00",
        expense_breakdown: { salaries: "3000.00", maintenance: "1000.00" },
        past_expenses: "3500.00",
        projected_expenses: "500.00",
        by_job_type: [{ job_type: "maintenance", expenses: "3000.00" }],
        by_employment_type: [{ employment_type: "full_time", expenses: "3000.00" }],
        by_period: [period],
      })
    if (url.pathname === "/api/v1/financials/summary")
      return Response.json({
        total_revenue: "0.00",
        total_expenses: "4000.00",
        net_profit: "-4000.00",
        past_net_profit: "-3500.00",
        projected_net_profit: "-500.00",
        profit_margin: null,
        by_period: [{ ...period, revenue: "0.00", net_profit: "-4000.00" }],
      })
    return Response.json(
      url.searchParams.get("group_by") === "day"
        ? { total_bookings: 0, by_facility: [] }
        : {
            total_revenue: "3000.00",
            past_revenue: "1000.00",
            projected_revenue: "2000.00",
            total_bookings: 2,
            average_booking_price: "1500.00",
            by_period: [{ ...group, period: "2026-12" }],
            by_facility_type: [group],
            by_facility: [{ ...group, facility_id: 7, facility_name: "Court 7" }],
          },
    )
  })
  render(
    <ThemeProvider theme={theme} defaultMode="dark" noSsr>
      <MemoryRouter initialEntries={["/admin/earnings"]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>,
  )
  expect(await screen.findByRole("link", { name: "Court 7" })).toHaveAttribute(
    "href",
    "/admin/facilities/7",
  )
  expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page")
  expect(screen.getByRole("heading", { name: "Financial overview" })).toBeInTheDocument()
  expect(requests[0].pathname).toBe("/api/v1/financials/revenue")
  expect(requests[0].searchParams.get("group_by")).toBe("month")
  expect(screen.getByText("$ 2,000")).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText("Group by"), { target: { value: "day" } })
  expect(await screen.findByText("No confirmed bookings match these filters.")).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText("Facility type"), { target: { value: "tennis" } })
  expect(requests.at(-1)?.searchParams.get("facility_type")).toBe("tennis")
  fireEvent.click(screen.getByRole("tab", { name: "Spending" }))
  expect(await screen.findByText("Salaries by role")).toBeInTheDocument()
  expect(screen.getByText("$ 1,000")).toBeInTheDocument()
  expect(screen.getByText("Full-time")).toBeInTheDocument()
  expect(requests.at(-1)?.searchParams.has("facility_type")).toBe(false)
  fireEvent.click(screen.getByRole("tab", { name: "Earnings" }))
  expect(await screen.findByText("-$ 4,000")).toBeInTheDocument()
  expect(screen.getByText("—")).toBeInTheDocument()
  expect(requests.at(-1)?.searchParams.get("group_by")).toBe("day")
})

test("Staff counts only active employees and keeps earlier periods searchable", async () => {
  vi.stubGlobal("fetch", async (input: URL) => {
    const url = new URL(input)
    if (url.pathname === "/api/v1/persons/") {
      return Response.json([{ id: 3, first_name: "Ana", last_name: "Perez" }])
    }
    if (url.pathname !== "/api/v1/staff/") throw new Error(url.pathname)
    const current = url.searchParams.get("page") === "2"
    return Response.json(
      [
        {
          id: current ? 2 : 1,
          employee_number: current ? "E2" : "E1",
          person_id: 3,
          active: current,
          started_on: current ? "2020-01-01" : "2018-01-01",
          ended_on: current ? null : "2019-12-31",
          job_type: "maintenance",
          employment_type: "full_time",
          monthly_salary: "1500.00",
          notes: null,
        },
      ],
      {
        headers: {
          "X-Pagination": JSON.stringify({
            total: 2,
            total_pages: 2,
            first_page: 1,
            last_page: 2,
            page: current ? 2 : 1,
          }),
        },
      },
    )
  })
  render(
    <ThemeProvider theme={theme} defaultMode="dark" noSsr>
      <MemoryRouter initialEntries={["/admin/staff"]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>,
  )
  expect(await screen.findByText("1 active staff · 2 employment periods")).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Staff" })).toHaveAttribute("aria-current", "page")
  expect(screen.getByRole("heading", { name: "Employees" })).toBeInTheDocument()
  expect(screen.getByLabelText("Status")).toHaveValue("Active")
  expect(screen.getByText("E2")).toBeInTheDocument()
  expect(screen.queryByText("E1")).not.toBeInTheDocument()
  fireEvent.change(screen.getByLabelText("Status"), { target: { value: "All" } })
  expect(screen.getAllByText("Ana Perez")).toHaveLength(2)
  fireEvent.change(screen.getByLabelText("Status"), { target: { value: "Former" } })
  expect(screen.getByText("E1")).toBeInTheDocument()
  expect(screen.queryByText("E2")).not.toBeInTheDocument()
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "E2" } })
  expect(screen.getByText("No employment periods match these filters.")).toBeInTheDocument()
})
