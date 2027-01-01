import { useState } from "react"
import { IconButton, InputAdornment, TextField } from "@mui/material"
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined"
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined"

type Props = {
  label: string
  name: string
  newPassword?: boolean
  onChange?: (value: string) => void
  error?: string
}

export function PasswordField({ label, name, newPassword = false, onChange, error }: Props) {
  const [visible, setVisible] = useState(false)
  return (
    <TextField
      required
      fullWidth
      label={label}
      name={name}
      type={visible ? "text" : "password"}
      autoComplete={newPassword ? "new-password" : "current-password"}
      onChange={(event) => onChange?.(event.target.value)}
      error={Boolean(error)}
      helperText={error}
      slotProps={{
        htmlInput: { minLength: newPassword ? 15 : 1, maxLength: 128 },
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                edge="end"
                aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  )
}
