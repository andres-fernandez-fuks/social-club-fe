import type { FacilityStatus } from "../api/types.ts"
import { facilityStatusOptions, optionLabel } from "../club/options.ts"
import { SoftChip, type SoftChipTone } from "./SoftChip.tsx"

const statusTone: Record<FacilityStatus, SoftChipTone> = {
  available: "success",
  maintenance: "warning",
  closed: "error",
}

export function FacilityStatusChip({
  status,
  size = "small",
}: {
  status: FacilityStatus
  size?: "small" | "medium"
}) {
  return (
    <SoftChip
      tone={statusTone[status] ?? "primary"}
      label={optionLabel(facilityStatusOptions, status)}
      size={size}
    />
  )
}
