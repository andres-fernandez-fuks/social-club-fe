import { useEffect, useState, type ReactNode } from "react"
import { Box, Button, CircularProgress, Paper, Typography } from "@mui/material"
import { Navigate, Route, Routes, useLocation } from "react-router"
import { apiClient, ApiError } from "../api"
import { LoginPage } from "../pages/LoginPage.tsx"

import { SessionContext, type Admin } from "./adminSessionContext.ts"

export function AdminSession({ children, homePath }: { children: ReactNode; homePath: string }) {
  const location = useLocation()
  const [admin, setAdmin] = useState<Admin | null>()
  const [notice, setNotice] = useState("")
  const [failure, setFailure] = useState<"offline" | "denied" | null>(null)
  const [attempt, setAttempt] = useState(0)
  function end(message: string) {
    setAdmin(null)
    setNotice(message)
  }
  useEffect(() => {
    const controller = new AbortController()
    let timer: number | undefined
    let delay = 3000
    async function check() {
      try {
        const { data } = await apiClient.get<Admin>("/api/v1/auth/me", {
          signal: controller.signal,
        })
        if (controller.signal.aborted) return
        if (!data?.email) throw new Error("Invalid session response")
        setFailure(null)
        setAdmin(data)
      } catch (e) {
        if (controller.signal.aborted) return
        setAdmin(null)
        if (e instanceof ApiError && e.status === 401) {
          setFailure(null)
        } else if (e instanceof ApiError && e.status === 403) {
          setFailure("denied")
        } else {
          setFailure("offline")
          timer = window.setTimeout(check, delay)
          delay = Math.min(delay * 2, 30000)
        }
      }
    }
    void check()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [attempt])

  useEffect(() => {
    if (!admin) return
    const expire = () => end("Your session ended. Sign in again.")
    window.addEventListener("club:unauthorized", expire)
    return () => window.removeEventListener("club:unauthorized", expire)
  }, [admin])

  async function login(email: string, password: string) {
    const { data } = await apiClient.post<Admin>("/api/v1/auth/login", { email, password })
    setNotice("")
    setAdmin(data)
  }
  if (admin === undefined || failure === "denied")
    return (
      <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        {failure === "denied" ? (
          <Paper component="main" sx={{ p: 4, maxWidth: 420, borderRadius: 3 }}>
            <Typography component="h1" variant="h5">
              Access denied
            </Typography>
            <Typography sx={{ my: 2 }}>
              You need an administrator account to access this page.
            </Typography>
            <Button variant="contained" onClick={() => setFailure(null)}>
              Sign in with another account
            </Button>
          </Paper>
        ) : (
          <CircularProgress aria-label="Checking session" />
        )}
      </Box>
    )
  const target: unknown = location.state?.returnTo
  const returnTo = typeof target === "string" && target.startsWith("/admin/") ? target : homePath
  return (
    <Routes>
      <Route
        path="/login"
        element={
          admin ? (
            <Navigate replace to={returnTo} />
          ) : (
            <LoginPage
              notice={notice}
              onLogin={login}
              retry={failure === "offline" ? () => setAttempt((n) => n + 1) : undefined}
            />
          )
        }
      />
      <Route
        path="*"
        element={
          admin ? (
            <SessionContext.Provider value={{ admin, end }}>{children}</SessionContext.Provider>
          ) : (
            <Navigate
              replace
              to="/login"
              state={{ returnTo: location.pathname + location.search + location.hash }}
            />
          )
        }
      />
    </Routes>
  )
}
