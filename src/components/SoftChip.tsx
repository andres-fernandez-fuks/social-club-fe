import Chip from "@mui/material/Chip"

export type SoftChipTone = "primary" | "info" | "warning" | "success" | "error"

export function SoftChip({ label, tone }: { label: string; tone: SoftChipTone }) {
  return (
    <Chip
      size="small"
      label={label}
      sx={{
        color: `var(--mui-palette-${tone}-main)`,
        bgcolor: `color-mix(in srgb, var(--mui-palette-${tone}-main) 18%, transparent)`,
        fontWeight: 650,
      }}
    />
  )
}
