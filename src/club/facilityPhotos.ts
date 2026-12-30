import basketballPhoto from "../assets/facilities/basketball.jpg"
import footballPhoto from "../assets/facilities/football.jpg"
import padelPhoto from "../assets/facilities/padel.jpg"
import poolPhoto from "../assets/facilities/pool.jpg"
import socialPhoto from "../assets/facilities/social.jpg"
import tennisPhoto from "../assets/facilities/tennis.jpg"
import type { FacilityType } from "../api/types.ts"

export type FacilityTypePhoto = {
  src: string
  alt: string
}

export const facilityTypePhotos: Record<FacilityType, FacilityTypePhoto> = {
  tennis: {
    src: tennisPhoto,
    alt: "Tennis court",
  },
  padel: {
    src: padelPhoto,
    alt: "Padel court",
  },
  football: {
    src: footballPhoto,
    alt: "Football pitch",
  },
  basketball: {
    src: basketballPhoto,
    alt: "Basketball court",
  },
  pool: {
    src: poolPhoto,
    alt: "Swimming pool",
  },
  social: {
    src: socialPhoto,
    alt: "Social hall",
  },
}
