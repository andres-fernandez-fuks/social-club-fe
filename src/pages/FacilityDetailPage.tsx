import { useCallback, useState, type ReactElement, type ReactNode } from "react"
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
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined"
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
      <Box>
        <Button component={RouterLink} to="/admin/facilities" sx={{ mb: 1, px: 0 }}>
          Back to facilities
        </Button>
        <Typography variant="h4" component="h1">
          {data?.facility.name ?? "Facility"}
        </Typography>
        <Typography color="text.secondary">
          {formatClubDate(date)}
          {data ? ` · ${data.facility.slot_minutes} min slots` : ""}
        </Typography>
      </Box>

      {error ? <Alert severity="error">{error}</Alert> : null}
      {loading ? <Typography>Loading…</Typography> : null}

      {data && !loading && !error ? (
        <>
          <FacilitySummary facility={data.facility} />

          <Stack spacing={1.5}>
            <Typography variant="h5" component="h2">
              Schedule
            </Typography>
            <Tabs
              value={view}
              onChange={(_event, nextView: ScheduleView) => setView(nextView)}
              aria-label="Schedule view"
            >
              <Tab value="today" label="Today" />
              <Tab value="week" label="This week" />
            </Tabs>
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

const summaryInset = 3
const summaryIconSize = 24

function FacilitySummary({ facility }: { facility: Facility }) {
  const photo = facilityTypePhotos[facility.facility_type]

  return (
    <Box sx={{ display: "flex", justifyContent: "center" }}>
      <Paper
        sx={{
          overflow: "hidden",
          width: "75%",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Stack direction="row" sx={{ alignItems: "stretch", height: 280 }}>
          <Box sx={{ width: "75%", p: summaryInset, minHeight: 0 }}>
            <Box
              component="img"
              src={photo.src}
              alt={photo.alt}
              sx={{
                display: "block",
                width: "100%",
                height: "100%",
                objectFit: "cover",
                borderRadius: 1,
              }}
            />
          </Box>
          <Box
            sx={{
              width: "25%",
              display: "grid",
              gridTemplateColumns: "auto auto",
              justifyContent: "center",
              alignContent: "center",
              alignItems: "center",
              columnGap: 2,
              rowGap: 2.1875,
              px: summaryInset,
              py: 2,
              minHeight: 0,
            }}
          >
            <DetailItem
              label="Type"
              icon={<CategoryOutlinedIcon titleAccess="Type" sx={{ fontSize: summaryIconSize }} />}
              value={optionLabel(facilityTypeOptions, facility.facility_type)}
            />
            <DetailItem
              label="Status"
              icon={<InfoOutlinedIcon titleAccess="Status" sx={{ fontSize: summaryIconSize }} />}
              value={<FacilityStatusChip status={facility.status} />}
            />
            <DetailItem
              label="Capacity"
              icon={
                <GroupsOutlinedIcon titleAccess="Capacity" sx={{ fontSize: summaryIconSize }} />
              }
              value={String(facility.capacity)}
            />
            <DetailItem
              label="Slot minutes"
              icon={
                <ScheduleOutlinedIcon
                  titleAccess="Slot minutes"
                  sx={{ fontSize: summaryIconSize }}
                />
              }
              value={String(facility.slot_minutes)}
            />
          </Box>
        </Stack>
      </Paper>
    </Box>
  )
}

function DaySchedule({ slots }: { slots: FacilitySlot[] }) {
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
          {slots.map((slot) => (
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
    </TableContainer>
  )
}

function WeekSchedule({ days, today }: { days: FacilityDaySchedule[]; today: string }) {
  const timeSlots = days[0]?.slots ?? []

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
          {timeSlots.map((slot, slotIndex) => (
            <TableRow key={slot.startAt.toISOString()}>
              <TableCell sx={{ minWidth: 132, py: 1.75 }}>
                {formatClubTime(slot.startAt)}–{formatClubTime(slot.endAt)}
              </TableCell>
              {days.map((day) => {
                const daySlot = day.slots[slotIndex]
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

function DetailItem({
  label,
  icon,
  value,
}: {
  label: string
  icon: ReactElement
  value: ReactNode
}) {
  return (
    <>
      <Box
        sx={{ display: "flex", justifyContent: "center", color: "text.secondary" }}
        title={label}
      >
        {icon}
      </Box>
      {typeof value === "string" ? <Typography>{value}</Typography> : value}
    </>
  )
}
