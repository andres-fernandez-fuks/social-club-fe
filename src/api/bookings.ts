import { apiClient, parsePagination, type ApiClient } from "./client.ts"
import type { Booking, BookingListParams, PagedResult } from "./types.ts"

export function createBookingsService(client: ApiClient) {
  return {
    async list(params?: BookingListParams, signal?: AbortSignal): Promise<PagedResult<Booking[]>> {
      const result = await client.get<Booking[]>("/api/v1/bookings/", {
        query: params,
        signal,
      })

      return {
        items: result.data,
        pagination: parsePagination(result.headers.get("X-Pagination")),
      }
    },
  }
}

export const bookingsService = createBookingsService(apiClient)
