import { useCallback } from "react"
import IconButton from "@mui/material/IconButton"
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined"
import { Link as RouterLink } from "react-router"
import { facilitiesService } from "../api/facilities.ts"
import { listAll } from "../api/listAll.ts"
import type { Facility, FacilityStatus, FacilityType } from "../api/types.ts"
import { facilityStatusOptions, facilityTypeOptions, optionLabel } from "../club/options.ts"
import { CrudPage } from "../components/CrudPage.tsx"
import { FacilityStatusChip } from "../components/FacilityStatusChip.tsx"
import { useAsyncLoad } from "../library/useAsyncLoad.ts"

type FacilityRow = Facility & { parent: string }

export function FacilitiesPage() {
  const loadFacilities = useCallback(async (signal: AbortSignal) => {
    const facilities = await listAll(facilitiesService.list, signal)
    return facilities.map((facility) => ({
      ...facility,
      parent:
        facilities.find((candidate) => candidate.id === facility.parent_id)?.name ??
        (facility.parent_id ? `Facility ${facility.parent_id}` : "—"),
    }))
  }, [])
  const {
    data: rows,
    loading,
    error,
    reload,
  } = useAsyncLoad(loadFacilities, [] as FacilityRow[], "Could not load facilities")

  return (
    <CrudPage
      title="Facilities"
      itemLabel="facility"
      description="Courts, pitches, pools, and social spaces. A parent facility is the larger shared space."
      rows={rows}
      loading={loading}
      error={error}
      emptyLabel="No facilities yet."
      columns={[
        { key: "name", label: "Name" },
        {
          key: "facility_type",
          label: "Type",
          render: (row) => optionLabel(facilityTypeOptions, row.facility_type),
        },
        {
          key: "status",
          label: "Status",
          render: (row) => <FacilityStatusChip status={row.status} />,
        },
        { key: "capacity", label: "Capacity" },
        { key: "slot_minutes", label: "Slot (min)" },
        { key: "parent", label: "Parent" },
      ]}
      fields={[
        { name: "name", label: "Name", required: true },
        {
          name: "facility_type",
          label: "Type",
          type: "select",
          required: true,
          options: facilityTypeOptions,
        },
        {
          name: "status",
          label: "Status",
          type: "select",
          required: true,
          options: facilityStatusOptions,
        },
        { name: "capacity", label: "Capacity", type: "number", required: true },
        { name: "slot_minutes", label: "Slot minutes", type: "number", required: true },
        {
          name: "parent_id",
          label: "Parent facility",
          type: "select",
          options: rows.map((facility) => ({
            value: String(facility.id),
            label: facility.name,
          })),
        },
      ]}
      toForm={(row) => ({
        name: row?.name ?? "",
        facility_type: row?.facility_type ?? "tennis",
        status: row?.status ?? "available",
        capacity: row ? String(row.capacity) : "4",
        slot_minutes: row ? String(row.slot_minutes) : "60",
        parent_id: row?.parent_id ? String(row.parent_id) : "",
      })}
      onSave={async (values, row) => {
        const payload = {
          name: values.name.trim(),
          facility_type: values.facility_type as FacilityType,
          status: values.status as FacilityStatus,
          capacity: Number(values.capacity),
          slot_minutes: Number(values.slot_minutes),
          parent_id: values.parent_id ? Number(values.parent_id) : null,
        }
        if (!payload.capacity || !payload.slot_minutes) {
          throw new Error("Capacity and slot minutes must be greater than zero")
        }
        if (row && payload.parent_id === row.id) {
          throw new Error("A facility cannot be its own parent")
        }
        if (row) {
          await facilitiesService.replace(row.id, payload)
        } else {
          await facilitiesService.create(payload)
        }
        reload()
      }}
      onDelete={async (row) => {
        await facilitiesService.delete(row.id)
        reload()
      }}
      extraActions={(row) => (
        <IconButton
          aria-label={`View ${row.name} schedule`}
          component={RouterLink}
          to={`/admin/facilities/${row.id}`}
        >
          <VisibilityOutlinedIcon />
        </IconButton>
      )}
    />
  )
}
