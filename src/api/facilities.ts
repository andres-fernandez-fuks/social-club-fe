import { apiClient, type ApiClient } from "./client.ts"
import { createResourceService } from "./resource.ts"
import type { Facility, FacilityPatch, FacilityWrite } from "./types.ts"

export function createFacilitiesService(client: ApiClient) {
  return createResourceService<Facility, FacilityWrite, FacilityWrite, FacilityPatch>(
    client,
    "/api/v1/facilities",
  )
}

export const facilitiesService = createFacilitiesService(apiClient)
