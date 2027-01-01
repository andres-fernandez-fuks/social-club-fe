import { useCallback, useState } from "react"
import AccountBalanceWalletOutlined from "@mui/icons-material/AccountBalanceWalletOutlined"
import HistoryOutlined from "@mui/icons-material/HistoryOutlined"
import TrendingUpOutlined from "@mui/icons-material/TrendingUpOutlined"
import EventAvailableOutlined from "@mui/icons-material/EventAvailableOutlined"
import PercentOutlined from "@mui/icons-material/PercentOutlined"
import SellOutlined from "@mui/icons-material/SellOutlined"
import BuildOutlined from "@mui/icons-material/BuildOutlined"
import GroupsOutlined from "@mui/icons-material/GroupsOutlined"
import { PieChart } from "@mui/x-charts/PieChart"
import {
  Tab,
  Tabs,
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
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material"
import { useTheme } from "@mui/material/styles"
import { BarChart } from "@mui/x-charts/BarChart"
import { Link as RouterLink } from "react-router"
import {
  getReport,
  type EarningsQuery,
  type ReportKind,
  type RevenueReport,
  type ExpenseReport,
  type SummaryReport,
} from "../api/earnings.ts"
import { facilityTypeOptions, optionLabel } from "../club/options.ts"
import { formatPriceAmount, formatPriceTick } from "../club/prices.ts"
import { TablePager } from "../components/TablePager.tsx"
import { useTablePage } from "../library/pagination.ts"
import { useAsyncLoad } from "../library/useAsyncLoad.ts"

const defaults: EarningsQuery = { group_by: "month" }

export function EarningsPage() {
  const [query, setQuery] = useState(defaults)
  const [kind, setKind] = useState<ReportKind>("revenue")
  const invalid = query.from_at && query.to_at && query.from_at > query.to_at
  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="h4" component="h1">
          Financial overview
        </Typography>
        <Typography>
          Estimated results from confirmed bookings, staff salaries and maintenance. Payments,
          membership fees and other costs are excluded.
        </Typography>
      </Box>
      <Tabs
        aria-label="Financial reports"
        sx={{ alignSelf: "flex-end" }}
        value={kind}
        onChange={(_, next: ReportKind) => {
          setKind(next)
          setQuery({ ...query, facility_type: undefined })
        }}
      >
        {Object.entries({ revenue: "Revenue", expenses: "Spending", summary: "Earnings" }).map(
          ([key, title]) => (
            <Tab
              key={key}
              id={"tab-" + key}
              aria-controls={"panel-" + key}
              value={key}
              label={title}
            />
          ),
        )}
      </Tabs>
      <Stack spacing={2} role="tabpanel" id={"panel-" + kind} aria-labelledby={"tab-" + kind}>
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
          {kind === "revenue" && (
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
          )}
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
        <Typography variant="body2" color="text.secondary">
          Dates use Buenos Aires time. Leave dates blank for all history through today. Choose a
          future end date for longer projections.
          {query.group_by === "week" && " Weeks start on Monday."}
        </Typography>
        {invalid ? (
          <Alert severity="warning">Choose an end date on or after the start date.</Alert>
        ) : (
          <Report kind={kind} key={JSON.stringify([kind, query])} query={query} />
        )}
      </Stack>
    </Stack>
  )
}

function Report({ kind, query }: { kind: ReportKind; query: EarningsQuery }) {
  const load = useCallback((signal: AbortSignal) => getReport(kind, query, signal), [kind, query])
  const { data, loading, error, reload } = useAsyncLoad(
    load,
    null,
    "Could not load financial report",
  )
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
  switch (data.kind) {
    case "revenue":
      return <Revenue data={data.data} group={query.group_by} />
    case "expenses":
      return <Spending data={data.data} group={query.group_by} />
    case "summary":
      return <Summary data={data.data} group={query.group_by} />
  }
}

type Group = EarningsQuery["group_by"]
function Metrics({
  items,
}: {
  items: { label: string; value: string; icon: typeof SellOutlined; color: string }[]
}) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(" + items.length + ", 1fr)", gap: 2 }}>
      {items.map(({ label, value, icon: Icon, color }) => (
        <Paper
          key={label}
          sx={{
            p: 2,
            textAlign: "center",
            borderRadius: 1.5,
            color,
            backgroundImage:
              "linear-gradient(145deg, color-mix(in srgb, currentColor 12%, transparent), transparent 75%)",
            border: "1px solid color-mix(in srgb, currentColor 22%, transparent)",
          }}
        >
          <Box
            sx={{
              display: "inline-grid",
              placeItems: "center",
              width: 36,
              height: 36,
              borderRadius: 1.5,
              mb: 1,
              bgcolor: "color-mix(in srgb, currentColor 14%, transparent)",
            }}
          >
            <Icon />
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            {label}
          </Typography>
          <Typography
            variant="h5"
            color="text.primary"
            sx={{
              mt: 0.5,
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
              letterSpacing: "-0.025em",
            }}
          >
            {value}
          </Typography>
        </Paper>
      ))}
    </Box>
  )
}

function Revenue({ data, group }: { data: RevenueReport; group: Group }) {
  const page = useTablePage(
    [...data.by_facility].sort((a, b) => Number(b.revenue) - Number(a.revenue)),
  )
  if (!data.total_bookings)
    return <Alert severity="info">No confirmed bookings match these filters.</Alert>
  const items = [
    {
      label: "Total revenue",
      value: formatPriceAmount(data.total_revenue),
      icon: AccountBalanceWalletOutlined,
      color: "primary.main",
    },
    {
      label: "Already started",
      value: formatPriceAmount(data.past_revenue),
      icon: HistoryOutlined,
      color: "success.main",
    },
    {
      label: "Projected",
      value: formatPriceAmount(data.projected_revenue),
      icon: TrendingUpOutlined,
      color: "secondary.main",
    },
    {
      label: "Confirmed bookings",
      value: data.total_bookings.toLocaleString(),
      icon: EventAvailableOutlined,
      color: "info.main",
    },
    {
      label: "Average price",
      value: formatPriceAmount(data.average_booking_price),
      icon: SellOutlined,
      color: "warning.main",
    },
  ]
  return (
    <>
      <Metrics items={items} />
      <Box
        sx={{ display: "grid", gridTemplateColumns: "minmax(0, 2fr) minmax(320px, 1fr)", gap: 2 }}
      >
        <Trend
          title={"Revenue by " + group}
          rows={data.by_period}
          series={[{ key: "revenue", label: "Revenue" }]}
        />
        <Ranking
          title="Revenue by facility type"
          rows={data.by_facility_type.map((r) => ({
            name: optionLabel(facilityTypeOptions, r.facility_type),
            amount: r.revenue,
          }))}
        />
      </Box>
      <TableContainer component={Paper}>
        <Typography variant="h6" sx={{ p: 2 }}>
          Revenue by facility
        </Typography>
        <Table aria-label="Revenue by facility">
          <TableHead>
            <TableRow>
              <TableCell>Facility</TableCell>
              <TableCell>Type</TableCell>
              <TableCell align="right">Bookings</TableCell>
              <TableCell align="right">Revenue</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {page.rows.map((row) => (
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
                <TableCell align="right">{formatPriceAmount(row.revenue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <TablePager {...page.pagination} />
      </TableContainer>
    </>
  )
}
function Ranking({ title, rows }: { title: string; rows: { name: string; amount: string }[] }) {
  const types = [...rows].sort((a, b) => Number(b.amount) - Number(a.amount))
  const peak = Number(types[0]?.amount)
  return (
    <Stack component={Paper} spacing={1.5} sx={{ p: 2 }}>
      <Typography variant="h6">{title}</Typography>
      {types.map((row) => (
        <Box key={row.name}>
          <Stack direction="row" sx={{ justifyContent: "space-between" }}>
            <Typography>{row.name}</Typography>
            <Typography>{formatPriceAmount(row.amount)}</Typography>
          </Stack>
          <Box sx={{ mt: 0.5, bgcolor: "action.hover", borderRadius: 1 }}>
            <Box
              sx={{
                height: 8,
                borderRadius: 1,
                bgcolor: "primary.main",
                width: peak ? (100 * Number(row.amount)) / peak + "%" : "0%",
              }}
            />
          </Box>
        </Box>
      ))}
    </Stack>
  )
}

type Point = { period: string; revenue?: string; expenses?: string; net_profit?: string }
function Trend({
  title,
  rows,
  series,
}: {
  title: string
  rows: Point[]
  series: { key: "revenue" | "expenses" | "net_profit"; label: string }[]
}) {
  const theme = useTheme()
  const chart = theme.vars?.palette.chart ?? theme.palette.chart
  return (
    <Paper sx={{ p: 2, minWidth: 0 }}>
      <Typography variant="h6">{title}</Typography>
      <Typography variant="body2" color="text.secondary">
        Periods without activity are omitted.
      </Typography>
      <BarChart
        height={270}
        hideLegend={series.length === 1}
        xAxis={[{ scaleType: "band", data: rows.map((r) => r.period) }]}
        yAxis={[
          {
            valueFormatter: formatPriceTick,
            width: 68,
            colorMap:
              series[0]?.key === "net_profit"
                ? { type: "piecewise", thresholds: [0], colors: [chart[2], chart[3]] }
                : undefined,
          },
        ]}
        series={series.map(({ key, label }) => ({
          label,
          color: key === "expenses" ? chart[2] : key === "revenue" ? chart[1] : chart[3],
          data: rows.map((r) => Number(r[key])),
          valueFormatter: formatPriceAmount,
        }))}
      />
    </Paper>
  )
}

function category(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", "-")
}
function Spending({ data, group }: { data: ExpenseReport; group: Group }) {
  const { salaries, maintenance } = data.expense_breakdown
  if (!data.by_period.length) return <Alert severity="info">No spending for this period.</Alert>
  return (
    <>
      <Metrics
        items={[
          {
            label: "Total spending",
            value: formatPriceAmount(data.total_expenses),
            icon: AccountBalanceWalletOutlined,
            color: "warning.main",
          },
          {
            label: "Estimated salaries",
            value: formatPriceAmount(salaries),
            icon: GroupsOutlined,
            color: "info.main",
          },
          {
            label: "Maintenance costs",
            value: formatPriceAmount(maintenance),
            icon: BuildOutlined,
            color: "success.main",
          },
          {
            label: "Accrued",
            value: formatPriceAmount(data.past_expenses),
            icon: HistoryOutlined,
            color: "primary.main",
          },
          {
            label: "Projected",
            value: formatPriceAmount(data.projected_expenses),
            icon: TrendingUpOutlined,
            color: "secondary.main",
          },
        ]}
      />
      <Typography variant="body2">
        Salaries accrue proportionally over each calendar month. Editing a salary also changes past
        estimates. Maintenance includes actual costs recorded on completed tasks, dated by
        completion.
      </Typography>
      <Box
        sx={{ display: "grid", gridTemplateColumns: "minmax(0, 2fr) minmax(320px, 1fr)", gap: 2 }}
      >
        <Trend
          title={"Spending by " + group}
          rows={data.by_period}
          series={[{ key: "expenses", label: "Spending" }]}
        />
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6">Spending breakdown</Typography>
          {Number(data.total_expenses) > 0 ? (
            <PieChart
              height={250}
              series={[
                {
                  innerRadius: 52,
                  valueFormatter: (item) => formatPriceAmount(item.value),
                  data: [
                    { id: "salaries", label: "Salaries", value: Number(salaries) },
                    { id: "maintenance", label: "Maintenance", value: Number(maintenance) },
                  ],
                },
              ]}
            />
          ) : (
            <Typography>No spending for this period.</Typography>
          )}
        </Paper>
      </Box>
      {data.by_job_type.length > 0 && (
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
          <Ranking
            title="Salaries by role"
            rows={data.by_job_type.map((r) => ({ name: category(r.job_type), amount: r.expenses }))}
          />
          <Ranking
            title="Salaries by employment type"
            rows={data.by_employment_type.map((r) => ({
              name: category(r.employment_type),
              amount: r.expenses,
            }))}
          />
        </Box>
      )}
    </>
  )
}
function Summary({ data, group }: { data: SummaryReport; group: Group }) {
  if (!data.by_period.length)
    return <Alert severity="info">No bookings or expenses for this period.</Alert>
  return (
    <>
      <Metrics
        items={[
          {
            label: "Revenue",
            value: formatPriceAmount(data.total_revenue),
            icon: AccountBalanceWalletOutlined,
            color: "primary.main",
          },
          {
            label: "Spending",
            value: formatPriceAmount(data.total_expenses),
            icon: SellOutlined,
            color: "warning.main",
          },
          {
            label: "Estimated net earnings",
            value: formatPriceAmount(data.net_profit),
            icon: TrendingUpOutlined,
            color: Number(data.net_profit) < 0 ? "error.main" : "success.main",
          },
          {
            label: "Net margin",
            value: data.profit_margin === null ? "—" : data.profit_margin + "%",
            icon: PercentOutlined,
            color: "secondary.main",
          },
        ]}
      />
      <Typography>
        Net earnings equal booking revenue minus salaries and maintenance costs. Past net earnings:{" "}
        {formatPriceAmount(data.past_net_profit)} · Projected net earnings:{" "}
        {formatPriceAmount(data.projected_net_profit)}
      </Typography>
      <Trend
        title={"Revenue and spending by " + group}
        rows={data.by_period}
        series={[
          { key: "revenue", label: "Revenue" },
          { key: "expenses", label: "Spending" },
        ]}
      />
      <Trend
        title={"Net earnings by " + group}
        rows={data.by_period}
        series={[{ key: "net_profit", label: "Net earnings" }]}
      />
    </>
  )
}
