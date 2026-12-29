import type { MembershipCategory } from "../api/types.ts"
import { membershipCategoryOptions, optionLabel } from "../club/options.ts"
import { SoftChip, type SoftChipTone } from "./SoftChip.tsx"

const categoryTone: Record<MembershipCategory, SoftChipTone> = {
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
  return (
    <SoftChip
      tone={categoryTone[category] ?? "primary"}
      label={label ?? optionLabel(membershipCategoryOptions, category)}
    />
  )
}
