import { useCallback, useEffect, useState } from "react"
import Alert from "@mui/material/Alert"
import Paper from "@mui/material/Paper"
import Link from "@mui/material/Link"
import Stack from "@mui/material/Stack"
import Table from "@mui/material/Table"
import TableBody from "@mui/material/TableBody"
import TableCell from "@mui/material/TableCell"
import TableContainer from "@mui/material/TableContainer"
import TableHead from "@mui/material/TableHead"
import TablePagination from "@mui/material/TablePagination"
import TableRow from "@mui/material/TableRow"
import TableSortLabel from "@mui/material/TableSortLabel"
import TextField from "@mui/material/TextField"
import Typography from "@mui/material/Typography"
import { bookingsService } from "../api/bookings.ts"
import { Link as RouterLink } from "react-router"
import { facilitiesService } from "../api/facilities.ts"
import { listAll } from "../api/listAll.ts"
import { personsService } from "../api/persons.ts"
import type { Booking, Facility, Person } from "../api/types.ts"
import {
  BOOKINGS_PAGE_SIZE,
  DEFAULT_BOOKING_SORT,
  bookingFiltersEqual,
  bookingListParams,
  bookingSortDirection,
  emptyBookingFilters,
  formatBookingDate,
  formatBookingTime,
  nextBookingSort,
  type BookingColumnFilters,
  type BookingSortField,
} from "../club/bookings.ts"
import { bookingStatusOptions, personName } from "../club/options.ts"
import { formatPriceAmount } from "../club/prices.ts"
import { BookingStatusChip } from "../components/BookingStatusChip.tsx"
import { useAsyncLoad } from "../library/useAsyncLoad.ts"
import "./BookingsPage.css"

type BookingLookups = {
  persons: Person[]
  facilities: Facility[]
}

const emptyLookups: BookingLookups = { persons: [], facilities: [] }
const emptyBookings = { items: [] as Booking[], pagination: null }

const columns: { key: BookingSortField; label: string }[] = [
  { key: "id", label: "ID" },
  { key: "person_id", label: "Person" },
  { key: "facility_id", label: "Facility" },
  { key: "start_at", label: "Start" },
  { key: "end_at", label: "End" },
  { key: "status", label: "Status" },
  { key: "price", label: "Price" },
]

export function BookingsPage() {
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState(DEFAULT_BOOKING_SORT)
  const [filters, setFilters] = useState(emptyBookingFilters)
  const [appliedFilters, setAppliedFilters] = useState(emptyBookingFilters)

  useEffect(() => {
    if (bookingFiltersEqual(filters, appliedFilters)) {
      return
    }

    const handle = window.setTimeout(() => {
      setAppliedFilters(filters)
      setPage(1)
    }, 300)

    return () => window.clearTimeout(handle)
  }, [appliedFilters, filters])

  const loadLookups = useCallback(async (signal: AbortSignal) => {
    const [persons, facilities] = await Promise.all([
      listAll(personsService.list, signal),
      listAll(facilitiesService.list, signal),
    ])
    return { persons, facilities }
  }, [])
  const { data: lookups, error: lookupError } = useAsyncLoad(
    loadLookups,
    emptyLookups,
    "Could not load booking filters",
  )

  const loadBookings = useCallback(
    (signal: AbortSignal) =>
      bookingsService.list(bookingListParams(page, appliedFilters, sort), signal),
    [appliedFilters, page, sort],
  )
  const { data, loading, error } = useAsyncLoad(
    loadBookings,
    emptyBookings,
    "Could not load bookings",
  )

  const facilityName = (facilityId: number) =>
    lookups.facilities.find((facility) => facility.id === facilityId)?.name ??
    `Facility ${facilityId}`

  const bookingPersonName = (booking: Booking) => {
    if (booking.person) {
      return personName(booking.person)
    }
    const person = lookups.persons.find((candidate) => candidate.id === booking.person_id)
    return person ? personName(person) : `Person ${booking.person_id}`
  }

  const updateFilter = (key: keyof BookingColumnFilters, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  return (
    <Stack className="bookings" spacing={2}>
      <div>
        <Typography variant="h4" component="h1">
          Bookings
        </Typography>
        <Typography color="text.secondary">
          Filter any column, sort by a header, and page through 25 bookings at a time. Newest start
          times are shown first.
        </Typography>
      </div>
      {lookupError ? <Alert severity="error">{lookupError}</Alert> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              {columns.map((column) => {
                const direction = bookingSortDirection(sort, column.key)
                return (
                  <TableCell key={column.key} sortDirection={direction ?? false}>
                    <TableSortLabel
                      active={direction !== undefined}
                      direction={direction ?? "asc"}
                      onClick={() => setSort((current) => nextBookingSort(current, column.key))}
                    >
                      {column.label}
                    </TableSortLabel>
                  </TableCell>
                )
              })}
            </TableRow>
            <TableRow>
              <TableCell>
                <TextField
                  size="small"
                  value={filters.id}
                  onChange={(event) => updateFilter("id", event.target.value)}
                  slotProps={{ htmlInput: { "aria-label": "Filter ID", inputMode: "numeric" } }}
                />
              </TableCell>
              <TableCell>
                <TextField
                  select
                  size="small"
                  value={filters.person_id}
                  onChange={(event) => updateFilter("person_id", event.target.value)}
                  slotProps={{
                    htmlInput: { "aria-label": "Filter person" },
                    select: { native: true },
                  }}
                >
                  <option value="">All</option>
                  {lookups.persons.map((person) => (
                    <option key={person.id} value={String(person.id)}>
                      {personName(person)}
                    </option>
                  ))}
                </TextField>
              </TableCell>
              <TableCell>
                <TextField
                  select
                  size="small"
                  value={filters.facility_id}
                  onChange={(event) => updateFilter("facility_id", event.target.value)}
                  slotProps={{
                    htmlInput: { "aria-label": "Filter facility" },
                    select: { native: true },
                  }}
                >
                  <option value="">All</option>
                  {lookups.facilities.map((facility) => (
                    <option key={facility.id} value={String(facility.id)}>
                      {facility.name}
                    </option>
                  ))}
                </TextField>
              </TableCell>
              <TableCell>
                <TextField
                  type="date"
                  size="small"
                  value={filters.start_on}
                  onChange={(event) => updateFilter("start_on", event.target.value)}
                  slotProps={{ htmlInput: { "aria-label": "Filter start" } }}
                />
              </TableCell>
              <TableCell>
                <TextField
                  type="date"
                  size="small"
                  value={filters.end_on}
                  onChange={(event) => updateFilter("end_on", event.target.value)}
                  slotProps={{ htmlInput: { "aria-label": "Filter end" } }}
                />
              </TableCell>
              <TableCell>
                <TextField
                  select
                  size="small"
                  value={filters.status}
                  onChange={(event) => updateFilter("status", event.target.value)}
                  slotProps={{
                    htmlInput: { "aria-label": "Filter status" },
                    select: { native: true },
                  }}
                >
                  <option value="">All</option>
                  {bookingStatusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </TextField>
              </TableCell>
              <TableCell>
                <TextField
                  size="small"
                  value={filters.price}
                  onChange={(event) => updateFilter("price", event.target.value)}
                  slotProps={{ htmlInput: { "aria-label": "Filter price" } }}
                />
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.items.map((booking) => (
              <TableRow key={booking.id} hover>
                <TableCell>{booking.id}</TableCell>
                <TableCell>{bookingPersonName(booking)}</TableCell>
                <TableCell>
                  <Link
                    component={RouterLink}
                    to={`/admin/facilities/${booking.facility_id}`}
                    color="inherit"
                  >
                    {facilityName(booking.facility_id)}
                  </Link>
                </TableCell>
                <TableCell>
                  <BookingInstant value={booking.start_at} />
                </TableCell>
                <TableCell>
                  <BookingInstant value={booking.end_at} />
                </TableCell>
                <TableCell>
                  <BookingStatusChip status={booking.status} />
                </TableCell>
                <TableCell>{formatPriceAmount(booking.price)}</TableCell>
              </TableRow>
            ))}
            {!loading && data.items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length}>
                  {bookingFiltersEqual(appliedFilters, emptyBookingFilters)
                    ? "No bookings yet."
                    : "No bookings match these filters."}
                </TableCell>
              </TableRow>
            ) : null}
            {loading && data.items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length}>Loading…</TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={data.pagination?.total ?? 0}
          page={Math.max(0, page - 1)}
          onPageChange={(_event, nextPage) => setPage(nextPage + 1)}
          rowsPerPage={BOOKINGS_PAGE_SIZE}
          rowsPerPageOptions={[BOOKINGS_PAGE_SIZE]}
          labelRowsPerPage=""
        />
      </TableContainer>
    </Stack>
  )
}

function BookingInstant({ value }: { value: string }) {
  return (
    <span className="booking-instant">
      <span>{formatBookingDate(value)}</span>
      <span>{formatBookingTime(value)}</span>
    </span>
  )
}
