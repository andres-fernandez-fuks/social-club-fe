import { useEffect, useState, type FormEvent } from "react"
import { Alert, Box, Button, Paper, Stack, TextField, Typography } from "@mui/material"
import SportsTennisOutlined from "@mui/icons-material/SportsTennisOutlined"
import { ApiError } from "../api"
import { ColorModeToggle } from "../components/ColorModeToggle.tsx"
import { PasswordField } from "../components/PasswordField.tsx"

export function LoginPage({
  notice,
  onLogin,
  retry,
}: {
  notice: string
  retry?: () => void
  onLogin: (email: string, password: string) => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  useEffect(() => {
    document.title = "Sign in · Club Admin"
  }, [])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || retry) return
    const form = new FormData(event.currentTarget)
    const email = form.get("email")
    const password = form.get("password")
    if (typeof email !== "string" || typeof password !== "string") return
    setBusy(true)
    setError("")
    try {
      await onLogin(email.trim(), password)
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 401
          ? "Invalid email or password."
          : e instanceof ApiError && e.status === 422
            ? "Check your email and password."
            : "Unable to sign in. Check your connection and try again.",
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <Box
      component="main"
      sx={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "radial-gradient(ellipse at top, rgba(53,126,237,.16), transparent 65%)",
      }}
    >
      <Box sx={{ position: "absolute", top: 20, right: 24 }}>
        <ColorModeToggle />
      </Box>
      <Paper
        variant="outlined"
        sx={{ width: 440, p: 5, borderRadius: 3, boxShadow: "0 16px 48px rgba(0,0,0,.08)" }}
      >
        <Stack component="form" spacing={3} onSubmit={submit}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <SportsTennisOutlined color="primary" />
            <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 2 }}>
              Club administration
            </Typography>
          </Stack>
          <Typography component="h1" variant="h4" sx={{ fontWeight: 650 }}>
            Sign in
          </Typography>
          {retry ? (
            <Alert
              severity="warning"
              action={
                <Button type="button" color="inherit" onClick={retry}>
                  Retry
                </Button>
              }
            >
              Unable to verify your session. Retrying automatically…
            </Alert>
          ) : error ? (
            <Alert severity="error">{error}</Alert>
          ) : (
            notice && <Alert severity="info">{notice}</Alert>
          )}
          <TextField
            required
            label="Email"
            name="email"
            type="email"
            autoComplete="username"
            slotProps={{ htmlInput: { maxLength: 254 } }}
          />
          <PasswordField label="Password" name="password" />
          <Button
            type="submit"
            size="large"
            variant="contained"
            loading={busy}
            disabled={Boolean(retry)}
          >
            Sign in
          </Button>
        </Stack>
      </Paper>
    </Box>
  )
}
