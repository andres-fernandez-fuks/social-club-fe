import { apiClient, type ApiClient } from "./client.ts"
import { createResourceService } from "./resource.ts"
import type { Person, PersonPatch, PersonWrite } from "./types.ts"

export function createPersonsService(client: ApiClient) {
  return createResourceService<Person, PersonWrite, PersonWrite, PersonPatch>(
    client,
    "/api/v1/persons",
  )
}

export const personsService = createPersonsService(apiClient)
