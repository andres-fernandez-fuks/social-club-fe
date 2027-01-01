import type { FacilityPrice, FacilityType, MembershipCategory } from "../api/types.ts"
import { facilityTypeOptions } from "./options.ts"
import { CLUB_TIME_ZONE, CLUB_UTC_OFFSET, clubToday, formatClubTime } from "./schedule.ts"

const amountFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
})
const compactFormat = new Intl.NumberFormat("en-US", { notation: "compact" })

function formatMoney(value: number, formatter: Intl.NumberFormat) {
  const amount = formatter.format(Math.abs(value))
  return (value < 0 && amount !== "0" ? "-$ " : "$ ") + amount
}

export function formatPriceAmount(amount: string | number | null) {
  return amount === null ? "" : formatMoney(Number(amount), amountFormat)
}

export function formatPriceTick(value: number) {
  return formatMoney(value, Math.abs(value) < 1000 ? amountFormat : compactFormat)
}

export function formatPriceInstant(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: CLUB_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value))
}

export function formatPriceChartTick(value: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: CLUB_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value)
}

export function clubDateTimeLocalValue(now = new Date()) {
  return `${clubToday(now)}T${formatClubTime(now)}`
}

export function clubDateTimeLocalToIso(value: string) {
  const [date, time] = value.split("T")
  if (!date || !time) {
    throw new Error("Enter a valid start date and time")
  }

  return `${date}T${time.slice(0, 5)}:00${CLUB_UTC_OFFSET}`
}

export function currentFacilityPrice(
  prices: FacilityPrice[],
  facilityType: FacilityType,
  category: MembershipCategory,
) {
  return prices.find(
    (price) =>
      price.facility_type === facilityType &&
      price.category === category &&
      price.valid_to === null,
  )
}

export function pricesForCategory(prices: FacilityPrice[], category: MembershipCategory) {
  return prices
    .filter((price) => price.category === category)
    .slice()
    .sort((left, right) => {
      const typeOrder =
        facilityTypeOptions.findIndex((option) => option.value === left.facility_type) -
        facilityTypeOptions.findIndex((option) => option.value === right.facility_type)
      if (typeOrder !== 0) {
        return typeOrder
      }

      return right.valid_from.localeCompare(left.valid_from) || right.id - left.id
    })
}

export type PriceChartSeries = {
  facilityType: FacilityType
  label: string
  values: Array<number | null>
}

export type PriceChart = {
  times: Date[]
  series: PriceChartSeries[]
}

export function buildPriceChart(
  prices: FacilityPrice[],
  category: MembershipCategory,
  now = new Date(),
): PriceChart {
  const categoryPrices = prices.filter((price) => price.category === category)
  const times = uniqueTimes([...categoryPrices.map((price) => new Date(price.valid_from)), now])

  return {
    times,
    series: facilityTypeOptions.map((option) => ({
      facilityType: option.value,
      label: option.label,
      values: times.map((time) => amountAt(categoryPrices, option.value, time)),
    })),
  }
}

function uniqueTimes(values: Date[]) {
  const stamps = Array.from(new Set(values.map((value) => value.getTime()))).sort(
    (left, right) => left - right,
  )
  return stamps.map((stamp) => new Date(stamp))
}

function amountAt(prices: FacilityPrice[], facilityType: FacilityType, time: Date) {
  const match = prices.find((price) => {
    if (price.facility_type !== facilityType) {
      return false
    }

    const start = new Date(price.valid_from)
    const end = price.valid_to ? new Date(price.valid_to) : null
    return start <= time && (end === null || end > time)
  })

  return match ? Number(match.amount) : null
}
