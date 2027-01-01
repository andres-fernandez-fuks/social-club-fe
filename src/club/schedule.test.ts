import { expect, test } from "vitest"
import type { Booking, Facility } from "../api/types.ts"
import {
  buildFacilityDaySlots,
  buildFacilityWeekSlots,
  clubDayBounds,
  clubToday,
  clubWeekBounds,
  clubWeekDates,
  formatClubTime,
} from "./schedule.ts"

const tennis: Facility = {
  id: 1,
  uuid: "facility-1",
  name: "Tennis 1",
  facility_type: "tennis",
  status: "available",
  capacity: 4,
  slot_minutes: 60,
  parent_id: null,
  created_at: "2026-12-29T00:00:00+00:00",
  updated_at: "2026-12-29T00:00:00+00:00",
}

function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 12,
    uuid: "booking-12",
    person_id: 1,
    person: { id: 1, first_name: "Lucía", last_name: "Fernández" },
    facility_id: 1,
    start_at: "2026-12-30T19:00:00-03:00",
    end_at: "2026-12-30T20:00:00-03:00",
    status: "confirmed",
    price: "8500.00",
    created_at: "2026-12-29T00:00:00+00:00",
    updated_at: "2026-12-29T00:00:00+00:00",
    ...overrides,
  }
}

test("blocking maintenance keeps an existing reservation visible for review", () => {
  const slots = buildFacilityDaySlots({
    facility: { ...tennis, status: "maintenance" },
    facilities: [tennis],
    bookings: [booking()],
    date: "2026-12-30",
  })
  expect(slots.filter((slot) => slot.status === "booked")).toMatchObject([
    { label: "Booked · Review", detail: "Lucía Fernández" },
  ])
  expect(slots[0]).toMatchObject({ status: "unavailable", label: "Maintenance" })
  expect(slots.some((slot) => slot.status === "available")).toBe(false)
})

test("club today uses the Argentina calendar date", () => {
  expect(clubToday(new Date("2026-12-30T02:30:00.000Z"))).toBe("2026-12-29")
  expect(clubToday(new Date("2026-12-30T03:00:00.000Z"))).toBe("2026-12-30")
})

test("club day bounds match the bookings list window", () => {
  expect(clubDayBounds("2026-12-30")).toEqual({
    from: "2026-12-30T00:00:00-03:00",
    to: "2026-12-31T00:00:00-03:00",
  })
})

test("club week covers today and the next six days", () => {
  expect(clubWeekDates("2026-12-30")).toEqual([
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
    "2027-01-03",
    "2027-01-04",
    "2027-01-05",
  ])
  expect(clubWeekBounds("2026-12-30")).toEqual({
    from: "2026-12-30T00:00:00-03:00",
    to: "2027-01-06T00:00:00-03:00",
  })
})

test("builds hourly slots and marks a confirmed booking", () => {
  const slots = buildFacilityDaySlots({
    facility: tennis,
    facilities: [tennis],
    bookings: [booking()],
    date: "2026-12-30",
  })

  expect(slots).toHaveLength(14)
  expect(slots[0]?.label).toBe("Available")
  const booked = slots.find((slot) => slot.status === "booked")
  expect(booked?.detail).toBe("Lucía Fernández")
  expect(formatClubTime(booked!.startAt)).toBe("19:00")
})

test("week slots keep a booking on its own day", () => {
  const week = buildFacilityWeekSlots({
    facility: tennis,
    facilities: [tennis],
    bookings: [booking()],
    start: "2026-12-30",
  })

  expect(week).toHaveLength(7)
  expect(week[0]?.slots.some((slot) => slot.status === "booked")).toBe(true)
  expect(week[1]?.slots.every((slot) => slot.status === "available")).toBe(true)
})
