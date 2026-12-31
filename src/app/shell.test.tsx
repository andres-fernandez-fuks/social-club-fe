import { cleanup, fireEvent, render, screen } from "@testing-library/react"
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
              end_at: `${date}T20:00:00-03:00`,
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
            slot_minutes: 60,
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
  expect(screen.getByRole("tab", { name: "This week" })).toBeInTheDocument()
  expect(await screen.findByText("Lucía Fernández")).toBeInTheDocument()
  expect(document.title).toBe("Facilities · Admin")

  fireEvent.click(screen.getByRole("tab", { name: "This week" }))
  for (const weekDate of weekDates) {
    expect(screen.getByText(formatClubDayHeader(weekDate))).toBeInTheDocument()
  }
  expect(screen.queryByText("Lucía Fernández")).not.toBeInTheDocument()
  expect(screen.getByText("Booked")).toBeInTheDocument()
  fireEvent.mouseOver(screen.getByText("Booked"))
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

  expect(await screen.findByRole("heading", { name: "Prices" })).toBeInTheDocument()
  expect(screen.getByRole("tab", { name: "All categories" })).toBeInTheDocument()
  expect(await screen.findByText("9,000.00")).toBeInTheDocument()
  expect(screen.getByText("5,000.00")).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Update Tennis Active price" })).toBeInTheDocument()
  expect(document.title).toBe("Prices · Admin")

  fireEvent.click(screen.getByRole("tab", { name: "Active" }))
  expect(screen.getByRole("heading", { name: "Price history" })).toBeInTheDocument()
  expect(screen.getByText("8,500.00")).toBeInTheDocument()
  expect(screen.getAllByText("9,000.00").length).toBeGreaterThan(0)
  expect(screen.getByText("Current")).toBeInTheDocument()
})
