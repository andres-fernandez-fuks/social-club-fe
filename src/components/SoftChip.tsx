import Chip from "@mui/material/Chip"

export type SoftChipTone = "primary" | "info" | "warning" | "success" | "error"

export function SoftChip({
  label,
  tone,
  size = "small",
}: {
  label: string
  tone: SoftChipTone
  size?: "small" | "medium"
}) {
  return (
    <Chip
      size={size}
      label={label}
      sx={{
        color: `var(--mui-palette-${tone}-main)`,
        bgcolor: `color-mix(in srgb, var(--mui-palette-${tone}-main) 18%, transparent)`,
        fontWeight: 650,
        ...(size === "medium" ? { fontSize: "0.95rem", height: 30 } : {}),
      }}
    />
  )
}
