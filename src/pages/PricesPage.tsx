import { useCallback, useMemo, useState } from "react"
import Alert from "@mui/material/Alert"
import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import Dialog from "@mui/material/Dialog"
import DialogActions from "@mui/material/DialogActions"
import DialogContent from "@mui/material/DialogContent"
import DialogTitle from "@mui/material/DialogTitle"
import IconButton from "@mui/material/IconButton"
import MenuItem from "@mui/material/MenuItem"
import Paper from "@mui/material/Paper"
import Stack from "@mui/material/Stack"
import Tab from "@mui/material/Tab"
import Table from "@mui/material/Table"
import TableBody from "@mui/material/TableBody"
import TableCell from "@mui/material/TableCell"
import TableContainer from "@mui/material/TableContainer"
import TableHead from "@mui/material/TableHead"
import TableRow from "@mui/material/TableRow"
import Tabs from "@mui/material/Tabs"
import TextField from "@mui/material/TextField"
import Typography from "@mui/material/Typography"
import EditOutlinedIcon from "@mui/icons-material/EditOutlined"
import { useTheme } from "@mui/material/styles"
import { LineChart } from "@mui/x-charts/LineChart"
import { facilityPricesService } from "../api/facilityPrices.ts"
import { listAll } from "../api/listAll.ts"
import type { FacilityPrice, FacilityType, MembershipCategory } from "../api/types.ts"
import { facilityTypeOptions, membershipCategoryOptions, optionLabel } from "../club/options.ts"
import {
  buildPriceChart,
  clubDateTimeLocalToIso,
  clubDateTimeLocalValue,
  currentFacilityPrice,
  formatPriceAmount,
  formatPriceTick,
  formatPriceChartTick,
  formatPriceInstant,
  pricesForCategory,
} from "../club/prices.ts"
import { TablePager } from "../components/TablePager.tsx"
import { useTablePage } from "../library/pagination.ts"
import { useAsyncLoad } from "../library/useAsyncLoad.ts"

type CategoryFilter = MembershipCategory | "all"

type PriceForm = {
  mode: "create" | "update"
  category: MembershipCategory
  facility_type: FacilityType
  amount: string
  valid_from: string
}

const emptyPrices: FacilityPrice[] = []

export function PricesPage() {
  const theme = useTheme()
  const chartColors = [
    theme.vars?.palette.chart[1] ?? theme.palette.chart[1],
    theme.vars?.palette.chart[2] ?? theme.palette.chart[2],
    theme.vars?.palette.chart[3] ?? theme.palette.chart[3],
    theme.vars?.palette.chart[4] ?? theme.palette.chart[4],
    theme.vars?.palette.primary.main ?? theme.palette.primary.main,
    theme.vars?.palette.secondary.main ?? theme.palette.secondary.main,
  ]
  const [category, setCategory] = useState<CategoryFilter>("all")
  const [editing, setEditing] = useState<PriceForm | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const loadPrices = useCallback(
    (signal: AbortSignal) =>
      listAll((params, innerSignal) => facilityPricesService.list(params, innerSignal), signal),
    [],
  )
  const {
    data: prices,
    loading,
    error,
    reload,
  } = useAsyncLoad(loadPrices, emptyPrices, "Could not load prices")

  const selectedCategory = category === "all" ? null : category
  const history = selectedCategory ? pricesForCategory(prices, selectedCategory) : []
  const chart = useMemo(
    () => (selectedCategory ? buildPriceChart(prices, selectedCategory) : null),
    [prices, selectedCategory],
  )

  const openCreate = () => {
    setFormError(null)
    setEditing({
      mode: "create",
      category: selectedCategory ?? "active",
      facility_type: "tennis",
      amount: "",
      valid_from: clubDateTimeLocalValue(),
    })
  }

  const openUpdate = (facilityType: FacilityType, membershipCategory: MembershipCategory) => {
    const current = currentFacilityPrice(prices, facilityType, membershipCategory)
    setFormError(null)
    setEditing({
      mode: current ? "update" : "create",
      category: membershipCategory,
      facility_type: facilityType,
      amount: current?.amount ?? "",
      valid_from: clubDateTimeLocalValue(),
    })
  }

  const closeDialog = () => {
    if (!saving) {
      setEditing(null)
    }
  }

  const save = async () => {
    if (!editing) {
      return
    }

    setSaving(true)
    setFormError(null)
    try {
      const amount = Number(editing.amount)
      if (!editing.amount.trim() || Number.isNaN(amount) || amount < 0) {
        throw new Error("Enter a price of zero or more")
      }

      await facilityPricesService.create({
        category: editing.category,
        facility_type: editing.facility_type,
        amount: amount.toFixed(2),
        valid_from: clubDateTimeLocalToIso(editing.valid_from),
      })
      setEditing(null)
      reload()
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Could not save this price")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Stack spacing={2}>
      <Stack
        direction="row"
        sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 2 }}
      >
        <Box>
          <Typography variant="h4" component="h1">
            Pricing
          </Typography>
          <Typography color="text.secondary">
            Current booking prices by facility type and membership category. Updating a price starts
            a new window and keeps the previous amount in history.
          </Typography>
        </Box>
        <Button variant="contained" onClick={openCreate}>
          Add
        </Button>
      </Stack>

      {error ? <Alert severity="error">{error}</Alert> : null}

      <Tabs
        value={category}
        onChange={(_event, value: CategoryFilter) => setCategory(value)}
        aria-label="Membership category"
      >
        <Tab value="all" label="All categories" />
        {membershipCategoryOptions.map((option) => (
          <Tab key={option.value} value={option.value} label={option.label} />
        ))}
      </Tabs>

      {selectedCategory ? (
        <CategoryPrices
          category={selectedCategory}
          prices={prices}
          history={history}
          chart={chart}
          chartColors={chartColors}
          loading={loading}
          onUpdate={openUpdate}
        />
      ) : (
        <CurrentPriceMatrix prices={prices} loading={loading} onUpdate={openUpdate} />
      )}

      <Dialog open={editing !== null} onClose={closeDialog} fullWidth maxWidth="sm">
        <DialogTitle>{editing?.mode === "update" ? "Update price" : "Add price"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {formError ? <Alert severity="error">{formError}</Alert> : null}
            <TextField
              label="Membership category"
              select
              required
              disabled={editing?.mode === "update"}
              value={editing?.category ?? "active"}
              onChange={(event) =>
                setEditing((current) =>
                  current
                    ? { ...current, category: event.target.value as MembershipCategory }
                    : current,
                )
              }
              fullWidth
            >
              {membershipCategoryOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Facility type"
              select
              required
              disabled={editing?.mode === "update"}
              value={editing?.facility_type ?? "tennis"}
              onChange={(event) =>
                setEditing((current) =>
                  current
                    ? { ...current, facility_type: event.target.value as FacilityType }
                    : current,
                )
              }
              fullWidth
            >
              {facilityTypeOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Amount"
              type="number"
              required
              value={editing?.amount ?? ""}
              onChange={(event) =>
                setEditing((current) =>
                  current ? { ...current, amount: event.target.value } : current,
                )
              }
              slotProps={{ htmlInput: { min: 0, step: "0.01" } }}
              fullWidth
            />
            <TextField
              label="Valid from"
              type="datetime-local"
              required
              value={editing?.valid_from ?? ""}
              onChange={(event) =>
                setEditing((current) =>
                  current ? { ...current, valid_from: event.target.value } : current,
                )
              }
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog}>Cancel</Button>
          <Button variant="contained" onClick={() => void save()} disabled={saving}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

function CurrentPriceMatrix({
  prices,
  loading,
  onUpdate,
}: {
  prices: FacilityPrice[]
  loading: boolean
  onUpdate: (facilityType: FacilityType, category: MembershipCategory) => void
}) {
  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Facility type</TableCell>
            {membershipCategoryOptions.map((option) => (
              <TableCell key={option.value}>{option.label}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {facilityTypeOptions.map((facilityType) => (
            <TableRow key={facilityType.value} hover>
              <TableCell>{facilityType.label}</TableCell>
              {membershipCategoryOptions.map((category) => {
                const current = currentFacilityPrice(prices, facilityType.value, category.value)
                return (
                  <TableCell key={category.value}>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center", justifyContent: "center" }}
                    >
                      <span>{current ? formatPriceAmount(current.amount) : "—"}</span>
                      <IconButton
                        aria-label={`Update ${facilityType.label} ${category.label} price`}
                        onClick={() => onUpdate(facilityType.value, category.value)}
                        size="small"
                      >
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
          {loading ? (
            <TableRow>
              <TableCell colSpan={membershipCategoryOptions.length + 1}>Loading…</TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

function CategoryPrices({
  category,
  prices,
  history,
  chart,
  chartColors,
  loading,
  onUpdate,
}: {
  category: MembershipCategory
  prices: FacilityPrice[]
  history: FacilityPrice[]
  chart: ReturnType<typeof buildPriceChart> | null
  chartColors: string[]
  loading: boolean
  onUpdate: (facilityType: FacilityType, category: MembershipCategory) => void
}) {
  const page = useTablePage(history, category)
  const categoryLabel = optionLabel(membershipCategoryOptions, category)

  return (
    <Stack spacing={2}>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Facility type</TableCell>
              <TableCell>Current price</TableCell>
              <TableCell>Valid from</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {facilityTypeOptions.map((facilityType) => {
              const current = currentFacilityPrice(prices, facilityType.value, category)
              return (
                <TableRow key={facilityType.value} hover>
                  <TableCell>{facilityType.label}</TableCell>
                  <TableCell>{current ? formatPriceAmount(current.amount) : "—"}</TableCell>
                  <TableCell>{current ? formatPriceInstant(current.valid_from) : "—"}</TableCell>
                  <TableCell>
                    <IconButton
                      aria-label={`Update ${facilityType.label} ${categoryLabel} price`}
                      onClick={() => onUpdate(facilityType.value, category)}
                    >
                      <EditOutlinedIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              )
            })}
            {loading ? (
              <TableRow>
                <TableCell colSpan={4}>Loading…</TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </TableContainer>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h6">Price history</Typography>
        {chart && chart.times.length > 0 ? (
          <LineChart
            height={280}
            colors={chartColors}
            xAxis={[
              {
                data: chart.times.map((time) => time.getTime()),
                scaleType: "time",
                valueFormatter: (value: number) => formatPriceChartTick(new Date(value)),
              },
            ]}
            yAxis={[{ label: "Price", valueFormatter: formatPriceTick, width: 92 }]}
            series={chart.series.map((series) => ({
              data: series.values,
              valueFormatter: formatPriceAmount,
              label: series.label,
              curve: "stepAfter",
              showMark: false,
            }))}
          />
        ) : (
          <Typography color="text.secondary">No price history for this category.</Typography>
        )}
      </Paper>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Facility type</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Valid from</TableCell>
              <TableCell>Valid to</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {page.rows.map((price) => (
              <TableRow key={price.id} hover>
                <TableCell>{optionLabel(facilityTypeOptions, price.facility_type)}</TableCell>
                <TableCell>{formatPriceAmount(price.amount)}</TableCell>
                <TableCell>{formatPriceInstant(price.valid_from)}</TableCell>
                <TableCell>
                  {price.valid_to ? formatPriceInstant(price.valid_to) : "Current"}
                </TableCell>
              </TableRow>
            ))}
            {!loading && history.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4}>No price history for this category.</TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
        <TablePager {...page.pagination} />
      </TableContainer>
    </Stack>
  )
}
