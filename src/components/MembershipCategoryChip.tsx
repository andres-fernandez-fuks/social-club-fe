import Chip from "@mui/material/Chip"
import type { MembershipCategory } from "../api/types.ts"
import { membershipCategoryOptions, optionLabel } from "../club/options.ts"

const categoryTone: Record<MembershipCategory, "primary" | "info" | "warning" | "success"> = {
  active: "primary",
  cadet: "info",
  lifetime: "warning",
  adherent: "success",
}

export function MembershipCategoryChip({
  category,
  label,
}: {
  category: MembershipCategory
  label?: string
}) {
  const tone = categoryTone[category] ?? "primary"

  return (
    <Chip
      size="small"
      label={label ?? optionLabel(membershipCategoryOptions, category)}
      sx={{
        color: `var(--mui-palette-${tone}-main)`,
        bgcolor: `color-mix(in srgb, var(--mui-palette-${tone}-main) 18%, transparent)`,
        fontWeight: 650,
      }}
    />
  )
}
