import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { MemoryRouter, useLocation } from "react-router"
import { afterEach, expect, test, vi } from "vitest"
import "@testing-library/jest-dom/vitest"
import { AdminSession } from "./AdminSession.tsx"
import { AppRoutes } from "./router.tsx"
import { ThemeProvider } from "@mui/material/styles"
import { theme } from "../theme.ts"
import { AdminAccount } from "../components/AdminAccount.tsx"
import { apiClient } from "../api"

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
const admin = { email: "admin@example.com", is_admin: true }
const unauthorized = () => Response.json({ detail: "Sign in required" }, { status: 401 })
const csrf = () => Response.json({ csrf_token: "token" })
const success = () => new Response(null, { status: 204 })
function Path() {
  const { pathname, search, hash } = useLocation()
  return <output>{pathname + search + hash}</output>
}
function start(
  fetchMock: ReturnType<typeof vi.fn>,
  path = "/admin/facilities/3?view=week#schedule",
) {
  vi.stubGlobal("fetch", fetchMock)
  render(
    <MemoryRouter initialEntries={[path]}>
      <Path />
      <AdminSession homePath="/admin/dashboard">
        <AdminAccount />
        Protected content
      </AdminSession>
    </MemoryRouter>,
  )
}
async function signIn() {
  const button = await screen.findByRole("button", { name: "Sign in" })
  fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: admin.email } })
  fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: "test login password" } })
  fireEvent.click(button)
}
async function menu() {
  fireEvent.click(await screen.findByRole("button", { name: /Account menu/ }))
}

test("the admin layout loads protected data only after sign-in", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(unauthorized())
    .mockResolvedValueOnce(csrf())
    .mockResolvedValueOnce(Response.json(admin))
    .mockResolvedValueOnce(Response.json([]))
  vi.stubGlobal("fetch", fetchMock)
  render(
    <ThemeProvider theme={theme} defaultMode="dark" noSsr>
      <MemoryRouter initialEntries={["/admin/persons"]}>
        <AdminSession homePath="/admin/dashboard">
          <AppRoutes />
        </AdminSession>
      </MemoryRouter>
    </ThemeProvider>,
  )
  await screen.findByRole("heading", { name: "Sign in" })
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(screen.queryByRole("navigation")).toBeNull()
  await signIn()
  expect(await screen.findByRole("heading", { name: "Persons" })).toBeInTheDocument()
  expect(new URL(fetchMock.mock.calls[3][0]).pathname).toBe("/api/v1/persons/")
})

test("sign-in restores the full requested path and logout removes protected content", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(unauthorized())
    .mockResolvedValueOnce(csrf())
    .mockResolvedValueOnce(Response.json(admin))
    .mockResolvedValueOnce(csrf())
    .mockResolvedValueOnce(success())
  start(fetchMock)
  expect(await screen.findByText("/login")).toBeInTheDocument()
  expect(screen.queryByText("Protected content")).toBeNull()
  await signIn()
  await menu()
  fireEvent.click(await screen.findByRole("menuitem", { name: "Sign out" }))
  expect(await screen.findByText("Signed out.")).toBeInTheDocument()
  expect(screen.queryByText("Protected content")).toBeNull()
  expect(fetchMock.mock.calls.map(([url]) => new URL(url).pathname)).toEqual([
    "/api/v1/auth/me",
    "/api/v1/auth/csrf",
    "/api/v1/auth/login",
    "/api/v1/auth/csrf",
    "/api/v1/auth/logout",
  ])
})

test("a protected request returning 401 prompts sign-in and restores the deep link", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(Response.json(admin))
    .mockResolvedValueOnce(unauthorized())
    .mockResolvedValueOnce(csrf())
    .mockResolvedValueOnce(Response.json(admin))
  start(fetchMock)
  await screen.findByText("Protected content")
  await act(async () => {
    await expect(apiClient.get("/api/v1/persons/")).rejects.toMatchObject({ status: 401 })
  })
  expect(await screen.findByText(/Your session ended/)).toBeInTheDocument()
  expect(screen.queryByText("Protected content")).toBeNull()
  await signIn()
  expect(await screen.findByText("/admin/facilities/3?view=week#schedule")).toBeInTheDocument()
})

test("failed login stays on login without a session expiry notice", async () => {
  start(
    vi
      .fn()
      .mockResolvedValueOnce(unauthorized())
      .mockResolvedValueOnce(csrf())
      .mockResolvedValueOnce(unauthorized()),
    "/login",
  )
  await signIn()
  expect(await screen.findByText("Invalid email or password.")).toBeInTheDocument()
  expect(screen.queryByText(/Your session ended/)).toBeNull()
})

test("an outage opens login and automatically restores the original page after recovery", async () => {
  vi.useFakeTimers()
  const fetchMock = vi
    .fn()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json(admin))
  await act(async () => {
    start(fetchMock)
  })
  expect(screen.getByText("/login")).toBeInTheDocument()
  expect(screen.getByText(/Retrying automatically/)).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Sign in" })).toBeDisabled()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(3000)
  })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5999)
  })
  expect(fetchMock).toHaveBeenCalledTimes(2)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1)
  })
  expect(screen.getByText("/admin/facilities/3?view=week#schedule")).toBeInTheDocument()
  expect(screen.getByText("Protected content")).toBeInTheDocument()
})

test("access denied offers another sign-in without retrying the forbidden request", async () => {
  start(vi.fn().mockResolvedValueOnce(new Response(null, { status: 403 })))
  fireEvent.click(await screen.findByRole("button", { name: "Sign in with another account" }))
  expect(await screen.findByText("/login")).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled()
})

test("a failed session check can be retried and signed-in users skip login", async () => {
  start(
    vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(Response.json(admin)),
    "/login",
  )
  fireEvent.click(await screen.findByRole("button", { name: "Retry" }))
  expect(await screen.findByText("/admin/dashboard")).toBeInTheDocument()
})

test("password changes require matching values and sign out after success", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(Response.json(admin))
    .mockResolvedValueOnce(csrf())
    .mockResolvedValueOnce(success())
  start(fetchMock)
  await menu()
  fireEvent.click(await screen.findByRole("menuitem", { name: "Change password" }))
  const submit = await screen.findByRole("button", { name: "Change password" })
  const fill = (label: RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  fill(/^Current password/, "current password")
  fill(/^New password/, "new long password")
  fill(/^Confirm new password/, "another password")
  expect(submit).toBeDisabled()
  fill(/^Confirm new password/, "new long password")
  fireEvent.click(submit)
  expect(await screen.findByText(/Password changed/)).toBeInTheDocument()
  expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({
    current_password: "current password",
    new_password: "new long password",
  })
})
