import type { Booking, Facility } from "../api/types.ts"
import { personName } from "./options.ts"

export const CLUB_TIME_ZONE = "America/Argentina/Buenos_Aires"
export const CLUB_UTC_OFFSET = "-03:00"
export const CLUB_OPENS_AT = "08:00"
export const CLUB_CLOSES_AT = "22:00"

export type SlotStatus = "available" | "booked" | "blocked" | "unavailable"

export type FacilitySlot = {
  startAt: Date
  endAt: Date
  status: SlotStatus
  label: string
  detail: string
}

export function clubToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CLUB_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
}

export function formatClubDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: CLUB_TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(clubLocalDate(date, "12:00"))
}

export function formatClubDayHeader(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: CLUB_TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(clubLocalDate(date, "12:00"))
}

export function formatClubTime(value: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: CLUB_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(value)
}

export function clubDayBounds(date: string) {
  return {
    from: `${date}T00:00:00${CLUB_UTC_OFFSET}`,
    to: `${nextDate(date)}T00:00:00${CLUB_UTC_OFFSET}`,
  }
}

export function clubWeekDates(start: string, days = 7) {
  const dates = [start]
  for (let index = 1; index < days; index += 1) {
    dates.push(nextDate(dates[index - 1]!))
  }
  return dates
}

export function clubWeekBounds(start: string, days = 7) {
  const dates = clubWeekDates(start, days)
  return {
    from: `${start}T00:00:00${CLUB_UTC_OFFSET}`,
    to: `${nextDate(dates[dates.length - 1]!)}T00:00:00${CLUB_UTC_OFFSET}`,
  }
}

export function buildFacilityDaySlots({
  facility,
  facilities,
  bookings,
  date,
}: {
  facility: Facility
  facilities: Facility[]
  bookings: Booking[]
  date: string
}): FacilitySlot[] {
  const slots: FacilitySlot[] = []
  const slotMs = facility.slot_minutes * 60_000
  const dayStart = clubLocalDate(date, CLUB_OPENS_AT)
  const dayEnd = clubLocalDate(date, CLUB_CLOSES_AT)
  const relatedIds = relatedFacilityIds(facility, facilities)
  const activeBookings = bookings.filter(
    (booking) => booking.status !== "cancelled" && relatedIds.has(booking.facility_id),
  )

  for (let start = dayStart.getTime(); start + slotMs <= dayEnd.getTime(); start += slotMs) {
    const startAt = new Date(start)
    const endAt = new Date(start + slotMs)
    slots.push(slotForRange(facility, facilities, activeBookings, startAt, endAt))
  }

  return slots
}

export type FacilityDaySchedule = {
  date: string
  slots: FacilitySlot[]
}

export function buildFacilityWeekSlots({
  facility,
  facilities,
  bookings,
  start,
  days = 7,
}: {
  facility: Facility
  facilities: Facility[]
  bookings: Booking[]
  start: string
  days?: number
}): FacilityDaySchedule[] {
  return clubWeekDates(start, days).map((date) => ({
    date,
    slots: buildFacilityDaySlots({
      facility,
      facilities,
      bookings,
      date,
    }),
  }))
}

function slotForRange(
  facility: Facility,
  facilities: Facility[],
  bookings: Booking[],
  startAt: Date,
  endAt: Date,
): FacilitySlot {
  const unavailable = facility.status === "maintenance" || facility.status === "closed"

  const overlapping = bookings.filter((booking) =>
    overlaps(new Date(booking.start_at), new Date(booking.end_at), startAt, endAt),
  )
  const ownBooking = overlapping.find((booking) => booking.facility_id === facility.id)
  if (ownBooking) {
    return {
      startAt,
      endAt,
      status: "booked",
      label: unavailable ? "Booked · Review" : "Booked",
      detail: ownBooking.person ? personName(ownBooking.person) : `Person ${ownBooking.person_id}`,
    }
  }

  if (unavailable) {
    return {
      startAt,
      endAt,
      status: "unavailable",
      label: facility.status === "maintenance" ? "Maintenance" : "Closed",
      detail: "This facility is not bookable.",
    }
  }
  const blockingBooking = overlapping[0]
  if (blockingBooking) {
    const blockingFacility = facilities.find((item) => item.id === blockingBooking.facility_id)
    return {
      startAt,
      endAt,
      status: "blocked",
      label: "Blocked",
      detail: blockingFacility
        ? `Shared space is booked on ${blockingFacility.name}.`
        : "Shared space is booked.",
    }
  }

  return {
    startAt,
    endAt,
    status: "available",
    label: "Available",
    detail: "Open for booking.",
  }
}

function relatedFacilityIds(facility: Facility, facilities: Facility[]) {
  const ids = new Set<number>([facility.id])
  if (facility.parent_id) {
    ids.add(facility.parent_id)
  }
  for (const candidate of facilities) {
    if (candidate.parent_id === facility.id) {
      ids.add(candidate.id)
    }
  }
  return ids
}

function overlaps(startA: Date, endA: Date, startB: Date, endB: Date) {
  return startA < endB && endA > startB
}

function clubLocalDate(date: string, time: string) {
  return new Date(`${date}T${time}:00${CLUB_UTC_OFFSET}`)
}

function nextDate(date: string) {
  const next = clubLocalDate(date, "12:00")
  next.setUTCDate(next.getUTCDate() + 1)
  return clubToday(next)
}
