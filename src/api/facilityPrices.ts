import { apiClient, parsePagination, type ApiClient } from "./client.ts"
import type {
  FacilityPrice,
  FacilityPriceListParams,
  FacilityPriceWrite,
  PagedResult,
} from "./types.ts"

export function createFacilityPricesService(client: ApiClient) {
  return {
    async list(
      params?: FacilityPriceListParams,
      signal?: AbortSignal,
    ): Promise<PagedResult<FacilityPrice[]>> {
      const result = await client.get<FacilityPrice[]>("/api/v1/facility-prices/", {
        query: params,
        signal,
      })

      return {
        items: result.data,
        pagination: parsePagination(result.headers.get("X-Pagination")),
      }
    },

    async getById(id: number, signal?: AbortSignal) {
      const result = await client.get<FacilityPrice>(`/api/v1/facility-prices/${id}`, { signal })
      return result.data
    },

    async create(data: FacilityPriceWrite, signal?: AbortSignal) {
      const result = await client.post<FacilityPrice>("/api/v1/facility-prices/", data, { signal })
      return result.data
    },
  }
}

export const facilityPricesService = createFacilityPricesService(apiClient)
