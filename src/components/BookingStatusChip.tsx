import type { BookingStatus } from "../api/types.ts"
import { bookingStatusOptions, optionLabel } from "../club/options.ts"
import { SoftChip, type SoftChipTone } from "./SoftChip.tsx"

const statusTone: Record<BookingStatus, SoftChipTone> = {
  pending: "warning",
  confirmed: "success",
  cancelled: "error",
}

export function BookingStatusChip({ status }: { status: BookingStatus }) {
  return (
    <SoftChip
      tone={statusTone[status] ?? "primary"}
      label={optionLabel(bookingStatusOptions, status)}
    />
  )
}
