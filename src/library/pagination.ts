import { useCallback, useState } from "react"
import type { PageParams, PagedResult } from "../api/types.ts"
import { useAsyncLoad } from "./useAsyncLoad.ts"

export const PAGE_SIZE = 20

export type PaginationProps = {
  page: number
  count: number
  setPage: (page: number) => void
}

export function useTablePage<T>(rows: T[], filter = "") {
  const [selection, select] = useState({ page: 1, filter })
  const page =
    filter === selection.filter
      ? Math.min(selection.page, Math.max(1, Math.ceil(rows.length / PAGE_SIZE)))
      : 1
  if (page !== selection.page || filter !== selection.filter) select({ page, filter })
  const offset = (page - 1) * PAGE_SIZE
  return {
    offset,
    rows: rows.slice(offset, offset + PAGE_SIZE),
    pagination: {
      page,
      count: rows.length,
      setPage: (next: number) => select({ page: next, filter }),
    },
  }
}

export function useServerPage<T>(
  list: (params: PageParams, signal: AbortSignal) => Promise<PagedResult<T[]>>,
  message: string,
) {
  const [page, setPage] = useState(1)
  const load = useCallback(
    async (signal: AbortSignal) => {
      const result = await list({ page, page_size: PAGE_SIZE }, signal)
      return { ...result, page }
    },
    [list, page],
  )
  const { data, loading, error, reload } = useAsyncLoad(load, null, message)
  const rows = data?.items ?? []
  return {
    rows,
    loading,
    error,
    reload,
    afterDelete: () => {
      if (rows.length === 1 && page > 1) setPage(page - 1)
      else reload()
    },
    pagination: { page: data?.page ?? 1, count: data?.pagination?.total ?? rows.length, setPage },
  }
}
