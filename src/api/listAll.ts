import type { PageParams, PagedResult } from "./types.ts"

export async function listAll<T, P extends PageParams = PageParams>(
  list: (params?: P, signal?: AbortSignal) => Promise<PagedResult<T[]>>,
  signal?: AbortSignal,
  filters?: Omit<P, keyof PageParams>,
) {
  const items: T[] = []
  let page = 1

  while (true) {
    const result = await list({ ...filters, page, page_size: 100 } as P, signal)
    items.push(...result.items)

    const totalPages = result.pagination?.total_pages ?? 1
    if (page >= totalPages || result.items.length === 0) {
      return items
    }

    page += 1
  }
}
