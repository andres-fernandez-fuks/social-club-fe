import { useCallback, useState } from "react"
import {
  Alert,
  Box,
  Button,
  LinearProgress,
  Link,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material"
import { useTheme } from "@mui/material/styles"
import { BarChart } from "@mui/x-charts/BarChart"
import { Link as RouterLink } from "react-router"
import { getEarnings, type EarningsQuery, type EarningsReport } from "../api/earnings.ts"
import { facilityTypeOptions, optionLabel } from "../club/options.ts"
import { formatPriceAmount } from "../club/prices.ts"
import { useAsyncLoad } from "../library/useAsyncLoad.ts"

const defaults: EarningsQuery = { group_by: "month" }
const compact = new Intl.NumberFormat("en-US", { notation: "compact" })

export function EarningsPage() {
  const [query, setQuery] = useState(defaults)
  const invalid = query.from_at && query.to_at && query.from_at > query.to_at
  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="h4" component="h1">
          Earnings
        </Typography>
        <Typography>
          Confirmed booking value, including future bookings. This report does not track payments
          collected.
        </Typography>
      </Box>
      <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
        {(["from_at", "to_at"] as const).map((field) => (
          <TextField
            key={field}
            size="small"
            type="date"
            label={field === "from_at" ? "From" : "Through"}
            slotProps={{ inputLabel: { shrink: true } }}
            value={query[field] ?? ""}
            onChange={(e) => setQuery({ ...query, [field]: e.target.value || undefined })}
          />
        ))}
        <TextField
          size="small"
          select
          label="Facility type"
          sx={{ minWidth: 180 }}
          slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          value={query.facility_type ?? ""}
          onChange={(e) =>
            setQuery({
              ...query,
              facility_type: (e.target.value || undefined) as EarningsQuery["facility_type"],
            })
          }
        >
          <option value="">All types</option>
          {facilityTypeOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </TextField>
        <TextField
          size="small"
          select
          label="Group by"
          sx={{ minWidth: 130 }}
          slotProps={{ select: { native: true } }}
          value={query.group_by}
          onChange={(e) =>
            setQuery({ ...query, group_by: e.target.value as EarningsQuery["group_by"] })
          }
        >
          <option value="day">Day</option>
          <option value="week">Week</option>
          <option value="month">Month</option>
          <option value="year">Year</option>
        </TextField>
        <Button onClick={() => setQuery(defaults)}>Reset</Button>
      </Stack>
      {invalid ? (
        <Alert severity="warning">Choose an end date on or after the start date.</Alert>
      ) : (
        <Report key={JSON.stringify(query)} query={query} />
      )}
    </Stack>
  )
}

function Report({ query }: { query: EarningsQuery }) {
  const load = useCallback((signal: AbortSignal) => getEarnings(query, signal), [query])
  const { data, loading, error, reload } = useAsyncLoad<EarningsReport | null>(
    load,
    null,
    "Could not load earnings",
  )
  const theme = useTheme()
  const chart = theme.vars?.palette.chart ?? theme.palette.chart
  if (error)
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" onClick={reload}>
            Retry
          </Button>
        }
      >
        {error}
      </Alert>
    )
  if (loading || !data) return <LinearProgress />
  if (!data.total_bookings)
    return <Alert severity="info">No confirmed bookings match these filters.</Alert>
  const types = [...data.by_facility_type].sort((a, b) => Number(b.earnings) - Number(a.earnings))
  const peak = Number(types[0]?.earnings)
  const facilities = [...data.by_facility].sort((a, b) => Number(b.earnings) - Number(a.earnings))
  return (
    <>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 2 }}>
        {[
          ["Total earnings", formatPriceAmount(data.total_earnings)],
          ["Already started", formatPriceAmount(data.past_earnings)],
          ["Projected", formatPriceAmount(data.projected_earnings)],
          ["Confirmed bookings", data.total_bookings.toLocaleString()],
          ["Average price", formatPriceAmount(data.average_booking_price)],
        ].map(([label, value]) => (
          <Paper key={label} sx={{ p: 2, textAlign: "center" }}>
            <Typography color="text.secondary">{label}</Typography>
            <Typography variant="h5">{value}</Typography>
          </Paper>
        ))}
      </Box>
      <Box
        sx={{ display: "grid", gridTemplateColumns: "minmax(0, 2fr) minmax(320px, 1fr)", gap: 2 }}
      >
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6">Earnings by {query.group_by}</Typography>
          <Typography variant="body2" color="text.secondary">
            Only periods with bookings are shown. Dates use Buenos Aires time.
            {query.group_by === "week" && " Weeks start on Monday."}
          </Typography>
          <BarChart
            height={260}
            hideLegend
            colors={[chart[1]]}
            xAxis={[{ scaleType: "band", data: data.by_period.map((row) => row.period) }]}
            yAxis={[{ valueFormatter: (v: number) => compact.format(v), width: 68 }]}
            series={[
              {
                label: "Earnings",
                data: data.by_period.map((row) => Number(row.earnings)),
                valueFormatter: (v) => (v === null ? "" : formatPriceAmount(String(v))),
              },
            ]}
          />
        </Paper>
        <Stack component={Paper} spacing={1.5} sx={{ p: 2 }}>
          <Typography variant="h6">Earnings by facility type</Typography>
          {types.map((row) => (
            <Box key={row.facility_type}>
              <Stack direction="row" sx={{ justifyContent: "space-between" }}>
                <Typography>{optionLabel(facilityTypeOptions, row.facility_type)}</Typography>
                <Typography>{formatPriceAmount(row.earnings)}</Typography>
              </Stack>
              <Box sx={{ mt: 0.5, bgcolor: "action.hover", borderRadius: 1 }}>
                <Box
                  sx={{
                    height: 8,
                    borderRadius: 1,
                    bgcolor: chart[2],
                    width: peak ? (100 * Number(row.earnings)) / peak + "%" : "0%",
                  }}
                />
              </Box>
            </Box>
          ))}
        </Stack>
      </Box>
      <Paper>
        <Typography variant="h6" sx={{ px: 2, pt: 2 }}>
          Earnings by facility
        </Typography>
        <Table aria-label="Earnings by facility">
          <TableHead>
            <TableRow>
              <TableCell>Facility</TableCell>
              <TableCell>Type</TableCell>
              <TableCell align="right">Bookings</TableCell>
              <TableCell align="right">Earnings</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {facilities.map((row) => (
              <TableRow key={row.facility_id}>
                <TableCell>
                  <Link
                    component={RouterLink}
                    color="inherit"
                    to={"/admin/facilities/" + row.facility_id}
                  >
                    {row.facility_name}
                  </Link>
                </TableCell>
                <TableCell>{optionLabel(facilityTypeOptions, row.facility_type)}</TableCell>
                <TableCell align="right">{row.bookings}</TableCell>
                <TableCell align="right">{formatPriceAmount(row.earnings)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </>
  )
}
