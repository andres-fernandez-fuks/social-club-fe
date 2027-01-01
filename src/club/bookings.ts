import type { BookingListParams, BookingStatus } from "../api/types.ts"
import { clubDayBounds } from "./schedule.ts"

import { PAGE_SIZE } from "../library/pagination.ts"
export const DEFAULT_BOOKING_SORT = "-start_at"

export type BookingSortField =
  | "id"
  | "person_id"
  | "facility_id"
  | "start_at"
  | "end_at"
  | "status"
  | "price"

export type BookingColumnFilters = {
  id: string
  person_id: string
  facility_id: string
  start_on: string
  end_on: string
  status: string
  price: string
}

export const emptyBookingFilters: BookingColumnFilters = {
  id: "",
  person_id: "",
  facility_id: "",
  start_on: "",
  end_on: "",
  status: "",
  price: "",
}

export function bookingFiltersEqual(left: BookingColumnFilters, right: BookingColumnFilters) {
  return (
    left.id === right.id &&
    left.person_id === right.person_id &&
    left.facility_id === right.facility_id &&
    left.start_on === right.start_on &&
    left.end_on === right.end_on &&
    left.status === right.status &&
    left.price === right.price
  )
}

export function bookingListParams(
  page: number,
  filters: BookingColumnFilters,
  sort: string,
): BookingListParams {
  const params: BookingListParams = {
    page,
    page_size: PAGE_SIZE,
    sort,
  }

  const id = parsePositiveInt(filters.id)
  if (id !== undefined) {
    params.id = id
  }

  const personId = parsePositiveInt(filters.person_id)
  if (personId !== undefined) {
    params.person_id = personId
  }

  const facilityId = parsePositiveInt(filters.facility_id)
  if (facilityId !== undefined) {
    params.facility_id = facilityId
  }

  if (isBookingStatus(filters.status)) {
    params.status = filters.status
  }

  const price = filters.price.trim()
  if (price) {
    params.price = price
  }

  if (filters.start_on) {
    const bounds = clubDayBounds(filters.start_on)
    params.start_at__gte = bounds.from
    params.start_at__lt = bounds.to
  }

  if (filters.end_on) {
    const bounds = clubDayBounds(filters.end_on)
    params.end_at__gte = bounds.from
    params.end_at__lt = bounds.to
  }

  return params
}

export function nextBookingSort(current: string, field: BookingSortField) {
  if (current === field) {
    return `-${field}`
  }
  if (current === `-${field}`) {
    return field
  }
  return field === "start_at" ? DEFAULT_BOOKING_SORT : field
}

export function bookingSortDirection(sort: string, field: BookingSortField) {
  if (sort === field) {
    return "asc" as const
  }
  if (sort === `-${field}`) {
    return "desc" as const
  }
  return undefined
}

export function formatBookingDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Argentina/Buenos_Aires",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value))
}

export function formatBookingTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Argentina/Buenos_Aires",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value))
}

function parsePositiveInt(value: string) {
  const trimmed = value.trim()
  if (!/^\d+$/.test(trimmed)) {
    return undefined
  }

  const parsed = Number(trimmed)
  return parsed > 0 ? parsed : undefined
}

function isBookingStatus(value: string): value is BookingStatus {
  return value === "pending" || value === "confirmed" || value === "cancelled"
}
