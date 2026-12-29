import { useCallback } from "react"
import { listAll } from "../api/listAll.ts"
import { membershipsService } from "../api/memberships.ts"
import { personsService } from "../api/persons.ts"
import type { Membership, MembershipCategory, MembershipStatus, Person } from "../api/types.ts"
import {
  membershipCategoryOptions,
  membershipStatusOptions,
  optionLabel,
  personName,
} from "../club/options.ts"
import { CrudPage } from "../components/CrudPage.tsx"
import { MembershipCategoryChip } from "../components/MembershipCategoryChip.tsx"
import { useAsyncLoad } from "../library/useAsyncLoad.ts"

type MembershipRow = Membership & { person: string }

type MembershipsData = {
  rows: MembershipRow[]
  persons: Person[]
}

const emptyMemberships: MembershipsData = { rows: [], persons: [] }

export function MembershipsPage() {
  const loadMemberships = useCallback(async (signal: AbortSignal) => {
    const [memberships, persons] = await Promise.all([
      listAll(membershipsService.list, signal),
      listAll(personsService.list, signal),
    ])

    return {
      persons,
      rows: memberships.map((membership) => {
        const person = persons.find((candidate) => candidate.id === membership.person_id)
        return {
          ...membership,
          person: person ? personName(person) : `Person ${membership.person_id}`,
        }
      }),
    }
  }, [])
  const { data, loading, error, reload } = useAsyncLoad(
    loadMemberships,
    emptyMemberships,
    "Could not load memberships",
  )

  return (
    <CrudPage
      title="Memberships"
      itemLabel="membership"
      description="Club memberships, including category, status, and dates."
      rows={data.rows}
      loading={loading}
      error={error}
      emptyLabel="No memberships yet."
      columns={[
        { key: "membership_number", label: "Number" },
        { key: "person", label: "Person" },
        {
          key: "category",
          label: "Category",
          render: (row) => (
            <MembershipCategoryChip category={row.category} label={row.category_name} />
          ),
        },
        {
          key: "status",
          label: "Status",
          render: (row) => optionLabel(membershipStatusOptions, row.status),
        },
        { key: "started_on", label: "Started" },
        { key: "ended_on", label: "Ended", render: (row) => row.ended_on ?? "—" },
      ]}
      fields={[
        {
          name: "person_id",
          label: "Person",
          type: "select",
          required: true,
          options: data.persons.map((person) => ({
            value: String(person.id),
            label: personName(person),
          })),
        },
        { name: "membership_number", label: "Membership number", required: true },
        {
          name: "category",
          label: "Category",
          type: "select",
          required: true,
          options: membershipCategoryOptions,
        },
        {
          name: "status",
          label: "Status",
          type: "select",
          required: true,
          options: membershipStatusOptions,
        },
        { name: "started_on", label: "Started on", type: "date", required: true },
        { name: "ended_on", label: "Ended on", type: "date" },
      ]}
      toForm={(row) => ({
        person_id: row ? String(row.person_id) : data.persons[0] ? String(data.persons[0].id) : "",
        membership_number: row?.membership_number ?? "",
        category: row?.category ?? "active",
        status: row?.status ?? "pending",
        started_on: row?.started_on ?? "",
        ended_on: row?.ended_on ?? "",
      })}
      onSave={async (values, row) => {
        const payload = {
          person_id: Number(values.person_id),
          membership_number: values.membership_number.trim(),
          category: values.category as MembershipCategory,
          status: values.status as MembershipStatus,
          started_on: values.started_on,
          ended_on: values.ended_on || null,
        }
        if (!payload.person_id) {
          throw new Error("Choose a person")
        }
        if (row) {
          await membershipsService.replace(row.id, payload)
        } else {
          await membershipsService.create(payload)
        }
        reload()
      }}
      onDelete={async (row) => {
        await membershipsService.delete(row.id)
        reload()
      }}
    />
  )
}
