import { expect, test } from "vitest"
import { facilityTypeOptions } from "./options.ts"
import { facilityTypePhotos } from "./facilityPhotos.ts"

test("every facility type has a generic photo", () => {
  for (const option of facilityTypeOptions) {
    const photo = facilityTypePhotos[option.value]
    expect(photo.src).toBeTruthy()
    expect(photo.alt).toBeTruthy()
  }
})
