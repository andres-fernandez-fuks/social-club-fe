import { useCallback } from "react"
import { listAll } from "../api/listAll.ts"
import { personsService } from "../api/persons.ts"
import type { DocumentType } from "../api/types.ts"
import { documentTypeOptions, optionLabel } from "../club/options.ts"
import { CrudPage } from "../components/CrudPage.tsx"
import { useAsyncLoad } from "../library/useAsyncLoad.ts"

export function PersonsPage() {
  const loadPersons = useCallback((signal: AbortSignal) => listAll(personsService.list, signal), [])
  const {
    data: rows,
    loading,
    error,
    reload,
  } = useAsyncLoad(loadPersons, [], "Could not load persons")

  return (
    <CrudPage
      title="Persons"
      itemLabel="person"
      description="People registered with the club, including members and applicants."
      rows={rows}
      loading={loading}
      error={error}
      emptyLabel="No persons yet."
      columns={[
        { key: "first_name", label: "First name" },
        { key: "last_name", label: "Last name" },
        {
          key: "document_type",
          label: "Document",
          render: (row) =>
            `${optionLabel(documentTypeOptions, row.document_type)} ${row.document_number}`,
        },
        { key: "date_of_birth", label: "Date of birth" },
        { key: "email", label: "Email", render: (row) => row.email ?? "—" },
        { key: "phone", label: "Phone", render: (row) => row.phone ?? "—" },
      ]}
      fields={[
        { name: "first_name", label: "First name", required: true },
        { name: "last_name", label: "Last name", required: true },
        {
          name: "document_type",
          label: "Document type",
          type: "select",
          required: true,
          options: documentTypeOptions,
        },
        { name: "document_number", label: "Document number", required: true },
        { name: "date_of_birth", label: "Date of birth", type: "date", required: true },
        { name: "email", label: "Email", type: "email" },
        { name: "phone", label: "Phone" },
      ]}
      toForm={(row) => ({
        first_name: row?.first_name ?? "",
        last_name: row?.last_name ?? "",
        document_type: row?.document_type ?? "dni",
        document_number: row?.document_number ?? "",
        date_of_birth: row?.date_of_birth ?? "",
        email: row?.email ?? "",
        phone: row?.phone ?? "",
      })}
      onSave={async (values, row) => {
        const payload = {
          first_name: values.first_name.trim(),
          last_name: values.last_name.trim(),
          document_type: values.document_type as DocumentType,
          document_number: values.document_number.trim(),
          date_of_birth: values.date_of_birth,
          email: values.email.trim() || null,
          phone: values.phone.trim() || null,
        }
        if (row) {
          await personsService.replace(row.id, payload)
        } else {
          await personsService.create(payload)
        }
        reload()
      }}
      onDelete={async (row) => {
        await personsService.delete(row.id)
        reload()
      }}
    />
  )
}
