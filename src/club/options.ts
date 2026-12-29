import type {
  DocumentType,
  FacilityStatus,
  FacilityType,
  MembershipCategory,
  MembershipStatus,
} from "../api/types.ts"

export const documentTypeOptions: { value: DocumentType; label: string }[] = [
  { value: "dni", label: "DNI" },
  { value: "passport", label: "Passport" },
  { value: "other", label: "Other" },
]

export const membershipCategoryOptions: { value: MembershipCategory; label: string }[] = [
  { value: "activo", label: "Activo" },
  { value: "cadete", label: "Cadete" },
  { value: "vitalicio", label: "Vitalicio" },
  { value: "adherente", label: "Adherente" },
]

export const membershipStatusOptions: { value: MembershipStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
  { value: "cancelled", label: "Cancelled" },
]

export const facilityTypeOptions: { value: FacilityType; label: string }[] = [
  { value: "tennis", label: "Tennis" },
  { value: "padel", label: "Padel" },
  { value: "football", label: "Football" },
  { value: "basketball", label: "Basketball" },
  { value: "pool", label: "Pool" },
  { value: "social", label: "Social" },
]

export const facilityStatusOptions: { value: FacilityStatus; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "maintenance", label: "Maintenance" },
  { value: "closed", label: "Closed" },
]

export function optionLabel(
  options: { value: string; label: string }[],
  value: string | null | undefined,
) {
  return options.find((option) => option.value === value)?.label ?? value ?? "—"
}

export function personName(person: { first_name: string; last_name: string }) {
  return `${person.first_name} ${person.last_name}`
}
