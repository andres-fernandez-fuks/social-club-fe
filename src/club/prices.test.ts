import { expect, test } from "vitest"
import type { FacilityPrice } from "../api/types.ts"
import {
  buildPriceChart,
  clubDateTimeLocalToIso,
  currentFacilityPrice,
  formatPriceAmount,
  pricesForCategory,
} from "./prices.ts"

function price(overrides: Partial<FacilityPrice> = {}): FacilityPrice {
  return {
    id: 1,
    uuid: "price-1",
    category: "active",
    category_name: "Active",
    facility_type: "tennis",
    amount: "8500.00",
    valid_from: "2020-01-01T00:00:00+00:00",
    valid_to: null,
    created_at: "2026-12-30T00:00:00+00:00",
    updated_at: "2026-12-30T00:00:00+00:00",
    ...overrides,
  }
}

test("rounds displayed amounts to whole units", () => {
  expect(formatPriceAmount("8500.49")).toBe("$ 8,500")
  expect(formatPriceAmount("8500.50")).toBe("$ 8,501")
  expect(formatPriceAmount(0)).toBe("$ 0")
  expect(formatPriceAmount(-0.25)).toBe("$ 0")
  expect(formatPriceAmount(-42.75)).toBe("-$ 43")
})

test("converts a club datetime-local value to an Argentina timestamp", () => {
  expect(clubDateTimeLocalToIso("2026-12-30T21:15")).toBe("2026-12-30T21:15:00-03:00")
})

test("finds the open price for a facility type and membership category", () => {
  const prices = [
    price({ id: 1, valid_to: "2027-01-01T00:00:00+00:00" }),
    price({
      id: 2,
      amount: "9000.00",
      valid_from: "2027-01-01T00:00:00+00:00",
    }),
    price({ id: 3, category: "cadet", amount: "5000.00" }),
  ]

  expect(currentFacilityPrice(prices, "tennis", "active")?.amount).toBe("9000.00")
})

test("orders category history by facility type and newest window first", () => {
  const history = pricesForCategory(
    [
      price({ id: 1, facility_type: "padel", amount: "9000.00" }),
      price({
        id: 2,
        amount: "8500.00",
        valid_to: "2027-01-01T00:00:00+00:00",
      }),
      price({
        id: 3,
        amount: "9000.00",
        valid_from: "2027-01-01T00:00:00+00:00",
      }),
    ],
    "active",
  )

  expect(history.map((item) => item.id)).toEqual([3, 2, 1])
})

test("builds a step chart of price over time for a membership category", () => {
  const chart = buildPriceChart(
    [
      price({
        id: 1,
        amount: "8500.00",
        valid_to: "2027-01-01T03:00:00-03:00",
      }),
      price({
        id: 2,
        amount: "9000.00",
        valid_from: "2027-01-01T03:00:00-03:00",
      }),
    ],
    "active",
    new Date("2027-01-02T12:00:00-03:00"),
  )

  expect(chart.times.map((time) => time.toISOString())).toEqual([
    "2020-01-01T00:00:00.000Z",
    "2027-01-01T06:00:00.000Z",
    "2027-01-02T15:00:00.000Z",
  ])
  expect(chart.series.find((series) => series.facilityType === "tennis")?.values).toEqual([
    8500, 9000, 9000,
  ])
})
