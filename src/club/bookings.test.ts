import { expect, test } from "vitest"
import {
  bookingListParams,
  bookingSortDirection,
  emptyBookingFilters,
  nextBookingSort,
} from "./bookings.ts"

test("booking list params default to newest start times and 25 rows", () => {
  expect(bookingListParams(1, emptyBookingFilters, "-start_at")).toEqual({
    page: 1,
    page_size: 25,
    sort: "-start_at",
  })
})

test("booking list params send column filters with the backend lookup names", () => {
  expect(
    bookingListParams(
      2,
      {
        id: "11",
        person_id: "5",
        facility_id: "1",
        start_on: "2026-12-30",
        end_on: "2026-12-30",
        status: "confirmed",
        price: "0.00",
      },
      "price",
    ),
  ).toEqual({
    page: 2,
    page_size: 25,
    sort: "price",
    id: 11,
    person_id: 5,
    facility_id: 1,
    status: "confirmed",
    price: "0.00",
    start_at__gte: "2026-12-30T00:00:00-03:00",
    start_at__lt: "2026-12-31T00:00:00-03:00",
    end_at__gte: "2026-12-30T00:00:00-03:00",
    end_at__lt: "2026-12-31T00:00:00-03:00",
  })
})

test("booking sort toggles a column between ascending and descending", () => {
  expect(nextBookingSort("-start_at", "start_at")).toBe("start_at")
  expect(nextBookingSort("start_at", "start_at")).toBe("-start_at")
  expect(nextBookingSort("-start_at", "price")).toBe("price")
  expect(bookingSortDirection("-start_at", "start_at")).toBe("desc")
  expect(bookingSortDirection("price", "price")).toBe("asc")
  expect(bookingSortDirection("-start_at", "id")).toBeUndefined()
})
