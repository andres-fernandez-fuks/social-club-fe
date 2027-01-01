import { useCallback, useState } from "react"
import Alert from "@mui/material/Alert"
import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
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
import Tooltip from "@mui/material/Tooltip"
import Typography from "@mui/material/Typography"
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined"
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined"
import ArrowBack from "@mui/icons-material/ArrowBack"
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined"
import { Link as RouterLink, useParams } from "react-router"
import { bookingsService } from "../api/bookings.ts"
import { facilitiesService } from "../api/facilities.ts"
import { listAll } from "../api/listAll.ts"
import type { Facility } from "../api/types.ts"
import { facilityTypePhotos } from "../club/facilityPhotos.ts"
import { facilityTypeOptions, optionLabel } from "../club/options.ts"
import {
  buildFacilityWeekSlots,
  clubToday,
  clubWeekBounds,
  formatClubDate,
  formatClubDayHeader,
  formatClubTime,
  type FacilityDaySchedule,
  type FacilitySlot,
  type SlotStatus,
} from "../club/schedule.ts"
import { FacilityStatusChip } from "../components/FacilityStatusChip.tsx"
import { SoftChip, type SoftChipTone } from "../components/SoftChip.tsx"
import { TablePager } from "../components/TablePager.tsx"
import { useTablePage } from "../library/pagination.ts"
import { useAsyncLoad } from "../library/useAsyncLoad.ts"

const slotTone: Record<SlotStatus, SoftChipTone> = {
  available: "success",
  booked: "primary",
  blocked: "warning",
  unavailable: "warning",
}

type ScheduleView = "today" | "week"

type FacilityDetail = {
  facility: Facility
  days: FacilityDaySchedule[]
}

const emptyDetail: FacilityDetail | null = null

export function FacilityDetailPage() {
  const { facilityId } = useParams()
  const id = Number(facilityId)
  const date = clubToday()
  const [view, setView] = useState<ScheduleView>("today")

  const loadDetail = useCallback(
    async (signal: AbortSignal) => {
      if (!Number.isInteger(id) || id < 1) {
        throw new Error("Facility not found")
      }

      const [facility, facilities] = await Promise.all([
        facilitiesService.getById(id, signal),
        listAll(facilitiesService.list, signal),
      ])
      const bounds = clubWeekBounds(date)
      const relatedIds = [
        facility.id,
        facility.parent_id,
        ...facilities
          .filter((candidate) => candidate.parent_id === facility.id)
          .map((candidate) => candidate.id),
      ].filter((facilityId): facilityId is number => facilityId !== null)
      const bookings = (
        await Promise.all(
          relatedIds.map((facilityId) =>
            listAll(
              (params, listSignal) =>
                bookingsService.list(
                  {
                    ...params,
                    facility_id: facilityId,
                    from: bounds.from,
                    to: bounds.to,
                  },
                  listSignal,
                ),
              signal,
            ),
          ),
        )
      ).flat()

      return {
        facility,
        days: buildFacilityWeekSlots({
          facility,
          facilities,
          bookings,
          start: date,
        }),
      }
    },
    [date, id],
  )
  const { data, loading, error } = useAsyncLoad(
    loadDetail,
    emptyDetail,
    "Could not load this facility",
  )

  return (
    <Stack spacing={2}>
      <Button
        component={RouterLink}
        to="/admin/facilities"
        startIcon={<ArrowBack />}
        sx={{ alignSelf: "flex-start", textTransform: "none", px: 0 }}
      >
        Back to facilities
      </Button>

      {error ? <Alert severity="error">{error}</Alert> : null}
      {loading ? <Typography>Loading…</Typography> : null}

      {data && !loading && !error ? (
        <>
          <FacilitySummary facility={data.facility} />

          <Stack spacing={1.5}>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
              <Box>
                <Typography variant="h5" component="h2">
                  Schedule
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {formatClubDate(date)}
                  {view === "week" && " – " + formatClubDate(data.days[data.days.length - 1].date)}
                </Typography>
              </Box>
              <Tabs
                value={view}
                onChange={(_event, nextView: ScheduleView) => setView(nextView)}
                aria-label="Schedule view"
              >
                <Tab value="today" label="Today" />
                <Tab value="week" label="Next 7 days" />
              </Tabs>
            </Stack>
            {view === "today" ? (
              <DaySchedule slots={data.days[0]?.slots ?? []} />
            ) : (
              <WeekSchedule days={data.days} today={date} />
            )}
          </Stack>
        </>
      ) : null}
    </Stack>
  )
}

function FacilitySummary({ facility }: { facility: Facility }) {
  const photo = facilityTypePhotos[facility.facility_type]
  return (
    <Paper
      component="section"
      aria-labelledby="facility-name"
      sx={{ position: "relative", overflow: "hidden", borderRadius: 2 }}
    >
      <Box
        component="img"
        src={photo.src}
        alt={photo.alt}
        sx={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "center 55%",
        }}
      />
      <Stack
        data-mui-color-scheme="dark"
        sx={{
          position: "relative",
          minHeight: 232,
          boxSizing: "border-box",
          justifyContent: "space-between",
          px: 4,
          py: 3.5,
          color: "#fff",
          background:
            "linear-gradient(180deg, rgba(9,14,30,.88), rgba(9,14,30,.58) 30%, rgba(9,14,30,.12) 54%, rgba(9,14,30,.88))",
        }}
      >
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: "flex-start", justifyContent: "space-between" }}
        >
          <Typography
            variant="h3"
            component="h1"
            id="facility-name"
            sx={{ fontWeight: 600, letterSpacing: "-0.03em", overflowWrap: "anywhere" }}
          >
            {facility.name}
          </Typography>
          <FacilityStatusChip status={facility.status} size="medium" />
        </Stack>
        <Stack
          direction="row"
          spacing={3}
          sx={{ mt: 2, alignSelf: "flex-end", alignItems: "center" }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <CategoryOutlinedIcon titleAccess="Type" fontSize="small" />
            <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: "0.16em" }}>
              {optionLabel(facilityTypeOptions, facility.facility_type)}
            </Typography>
          </Stack>
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center", borderLeft: "1px solid rgba(255,255,255,.36)", pl: 3 }}
          >
            <GroupsOutlinedIcon titleAccess="Capacity" fontSize="small" />
            <Typography>
              {facility.capacity} {facility.capacity === 1 ? "person" : "people"}
            </Typography>
          </Stack>
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center", borderLeft: "1px solid rgba(255,255,255,.36)", pl: 3 }}
          >
            <ScheduleOutlinedIcon titleAccess="Slot duration" fontSize="small" />
            <Typography>{facility.slot_minutes} min slots</Typography>
          </Stack>
        </Stack>
      </Stack>
    </Paper>
  )
}

function DaySchedule({ slots }: { slots: FacilitySlot[] }) {
  const page = useTablePage(slots, slots[0]?.startAt.toISOString())
  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Time</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Detail</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {page.rows.map((slot) => (
            <TableRow key={slot.startAt.toISOString()}>
              <TableCell>
                {formatClubTime(slot.startAt)}–{formatClubTime(slot.endAt)}
              </TableCell>
              <TableCell>
                <SoftChip label={slot.label} tone={slotTone[slot.status]} />
              </TableCell>
              <TableCell>{slot.detail}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <TablePager {...page.pagination} />
    </TableContainer>
  )
}

function WeekSchedule({ days, today }: { days: FacilityDaySchedule[]; today: string }) {
  const page = useTablePage(days[0]?.slots ?? [], days[0]?.date)

  return (
    <TableContainer component={Paper}>
      <Table sx={{ minWidth: 1180 }}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ minWidth: 132, py: 1.75 }}>Time</TableCell>
            {days.map((day) => (
              <TableCell
                key={day.date}
                sx={{
                  minWidth: 148,
                  py: 1.75,
                  ...(day.date === today ? { fontWeight: 700 } : {}),
                }}
              >
                {formatClubDayHeader(day.date)}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {page.rows.map((slot, slotIndex) => (
            <TableRow key={slot.startAt.toISOString()}>
              <TableCell sx={{ minWidth: 132, py: 1.75 }}>
                {formatClubTime(slot.startAt)}–{formatClubTime(slot.endAt)}
              </TableCell>
              {days.map((day) => {
                const daySlot = day.slots[page.offset + slotIndex]
                return (
                  <TableCell key={day.date} sx={{ minWidth: 148, py: 1.75 }}>
                    {daySlot ? <WeekSlotChip slot={daySlot} /> : "—"}
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <TablePager {...page.pagination} />
    </TableContainer>
  )
}

function WeekSlotChip({ slot }: { slot: FacilitySlot }) {
  const chip = <SoftChip label={slot.label} tone={slotTone[slot.status]} />

  if (slot.status !== "booked") {
    return chip
  }

  return (
    <Tooltip title={slot.detail}>
      <Box component="span" sx={{ display: "inline-flex" }}>
        {chip}
      </Box>
    </Tooltip>
  )
}
