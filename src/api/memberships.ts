import { apiClient, type ApiClient } from "./client.ts"
import { createResourceService } from "./resource.ts"
import type { Membership, MembershipPatch, MembershipWrite } from "./types.ts"

export function createMembershipsService(client: ApiClient) {
  return createResourceService<Membership, MembershipWrite, MembershipWrite, MembershipPatch>(
    client,
    "/api/v1/memberships",
  )
}

export const membershipsService = createMembershipsService(apiClient)
