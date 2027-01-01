import Chip from "@mui/material/Chip"
import { palettes, type ChipPalette } from "../theme/palette.ts"

export type SoftChipTone = "primary" | "info" | "warning" | "success" | "error" | keyof ChipPalette

export function SoftChip({
  label,
  tone,
  size = "small",
}: {
  label: string
  tone: SoftChipTone
  size?: "small" | "medium"
}) {
  const custom = tone in palettes.light.chip
  const color = custom ? `var(--mui-palette-chip-${tone})` : `var(--mui-palette-${tone}-main)`
  return (
    <Chip
      size={size}
      label={label}
      sx={{
        color,
        bgcolor: `color-mix(in srgb, ${color} ${custom ? 10 : 18}%, transparent)`,
        fontWeight: 650,
        ...(size === "medium" ? { fontSize: "0.95rem", height: 30 } : {}),
      }}
    />
  )
}
