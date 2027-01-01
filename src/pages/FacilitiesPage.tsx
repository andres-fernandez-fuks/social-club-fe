import { useCallback, useState } from "react"
import IconButton from "@mui/material/IconButton"
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined"
import { Link as RouterLink } from "react-router"
import { facilitiesService } from "../api/facilities.ts"
import { listAll } from "../api/listAll.ts"
import type { FacilityStatus, FacilityType } from "../api/types.ts"
import { facilityStatusOptions, facilityTypeOptions, optionLabel } from "../club/options.ts"
import { CrudPage } from "../components/CrudPage.tsx"
import { FacilityStatusChip } from "../components/FacilityStatusChip.tsx"
import { useAsyncLoad } from "../library/useAsyncLoad.ts"

import { useServerPage } from "../library/pagination.ts"

export function FacilitiesPage() {
  const { rows, loading, error, reload, afterDelete, pagination } = useServerPage(
    facilitiesService.list,
    "Could not load facilities",
  )
  const [editing, setEditing] = useState(false)
  const needsParents =
    pagination.count > rows.length &&
    (editing ||
      rows.some(
        (row) => row.parent_id !== null && !rows.some((other) => other.id === row.parent_id),
      ))
  const loadParents = useCallback(
    async (signal: AbortSignal) => (needsParents ? listAll(facilitiesService.list, signal) : []),
    [needsParents],
  )
  const parents = useAsyncLoad(loadParents, [], "Could not load parent facilities")
  const options = needsParents ? parents.data : rows
  return (
    <CrudPage
      title="Facilities"
      itemLabel="facility"
      description="Courts, pitches, pools, and social spaces. A parent facility is the larger shared space."
      pagination={pagination}
      rows={rows}
      loading={loading}
      error={error ?? parents.error}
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
        {
          key: "parent",
          label: "Parent",
          render: (row) =>
            options.find((f) => f.id === row.parent_id)?.name ??
            (row.parent_id ? "Facility " + row.parent_id : "—"),
        },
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
          options: options.map((facility) => ({
            value: String(facility.id),
            label: facility.name,
          })),
        },
      ]}
      toForm={(row) => {
        setEditing(true)
        return {
          name: row?.name ?? "",
          facility_type: row?.facility_type ?? "tennis",
          status: row?.status ?? "available",
          capacity: row ? String(row.capacity) : "4",
          slot_minutes: row ? String(row.slot_minutes) : "60",
          parent_id: row?.parent_id ? String(row.parent_id) : "",
        }
      }}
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
          // The reported status can be a temporary maintenance override.
          const { status, ...fields } = payload
          await facilitiesService.patch(row.id, status === row.status ? fields : payload)
        } else {
          await facilitiesService.create(payload)
        }
        reload()
        if (needsParents) parents.reload()
      }}
      onDelete={async (row) => {
        await facilitiesService.delete(row.id)
        afterDelete()
        if (needsParents) parents.reload()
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
