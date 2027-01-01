import { useState, type FormEvent } from "react"
import {
  Alert,
  Avatar,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from "@mui/material"
import ExpandMore from "@mui/icons-material/ExpandMore"
import LockOutlined from "@mui/icons-material/LockOutlined"
import Logout from "@mui/icons-material/Logout"
import { apiClient, ApiError } from "../api"
import { useAdminSession } from "../app/adminSessionContext.ts"
import { PasswordField } from "./PasswordField.tsx"

export function AdminAccount() {
  const session = useAdminSession()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [changing, setChanging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  if (!session) return null
  const { admin, end } = session
  async function logout() {
    setAnchor(null)
    setBusy(true)
    setError("")
    try {
      await apiClient.post("/api/v1/auth/logout", {})
      end("Signed out.")
    } catch {
      setError("Could not sign out. Please try again.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <Stack direction="row" spacing={1} sx={{ ml: "auto", alignItems: "center" }}>
      {error && (
        <Alert severity="error" onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      <Button
        aria-label={"Account menu for " + admin.email}
        color="inherit"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        aria-controls={anchor ? "account-menu" : undefined}
        onClick={(e) => setAnchor(e.currentTarget)}
        disabled={busy}
        endIcon={<ExpandMore />}
      >
        <Avatar
          sx={{
            width: 34,
            height: 34,
            fontSize: 16,
            fontWeight: 600,
            bgcolor: "secondary.main",
            color: "secondary.contrastText",
          }}
        >
          {admin.email.charAt(0).toUpperCase()}
        </Avatar>
      </Button>
      <Menu
        id="account-menu"
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Box sx={{ px: 2, py: 1, minWidth: 240 }}>
          <Typography sx={{ fontWeight: 600 }}>Administrator</Typography>
          <Typography variant="body2" color="text.secondary">
            {admin.email}
          </Typography>
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            setAnchor(null)
            setChanging(true)
          }}
        >
          <ListItemIcon>
            <LockOutlined fontSize="small" />
          </ListItemIcon>
          Change password
        </MenuItem>
        <MenuItem onClick={logout} sx={{ color: "error.main" }}>
          <ListItemIcon>
            <Logout color="error" fontSize="small" />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>
      {changing && <ChangePasswordDialog close={() => setChanging(false)} end={end} />}
    </Stack>
  )
}

function ChangePasswordDialog({
  close,
  end,
}: {
  close: () => void
  end: (notice: string) => void
}) {
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const valid = Array.from(password).length >= 15 && password === confirmation
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid || busy) return
    const form = new FormData(event.currentTarget)
    setError("")
    setBusy(true)
    try {
      await apiClient.patch("/api/v1/auth/password", {
        current_password: form.get("current_password"),
        new_password: password,
      })
      end("Password changed. Sign in with your new password.")
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 400
          ? e.message
          : "Could not change your password. Please try again.",
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open
      fullWidth
      maxWidth="xs"
      onClose={busy ? undefined : close}
      aria-labelledby="password-title"
    >
      <Box component="form" onSubmit={submit}>
        <DialogTitle id="password-title">Change password</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <PasswordField label="Current password" name="current_password" />
            <PasswordField
              label="New password"
              name="new_password"
              newPassword
              onChange={setPassword}
              error={
                password && Array.from(password).length < 15
                  ? "Use at least 15 characters."
                  : undefined
              }
            />
            <PasswordField
              label="Confirm new password"
              name="confirmation"
              newPassword
              onChange={setConfirmation}
              error={
                confirmation && confirmation !== password ? "Passwords do not match." : undefined
              }
            />
            <Typography variant="body2" color="text.secondary">
              Use 15–128 characters. Changing your password signs you out on all devices.
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button disabled={busy} onClick={close}>
            Cancel
          </Button>
          <Button variant="contained" type="submit" disabled={!valid} loading={busy}>
            Change password
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}
