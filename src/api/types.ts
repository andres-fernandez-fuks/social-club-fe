export type ProblemFieldError = {
  detail: string
  pointer: string
}

export type ProblemDetail = {
  type: string
  title: string
  status: number
  detail: string
  instance: string
  errors?: ProblemFieldError[]
}

export type Pagination = {
  total: number
  total_pages: number
  first_page: number
  last_page: number
  page: number
  next_page?: number
  previous_page?: number
}

export type PageParams = {
  page?: number
  page_size?: number
}

export type PagedResult<T> = {
  items: T
  pagination: Pagination | null
}

export type Healthz = {
  status: string
}

export type Readyz = {
  status: string
  database: string
}

export type User = {
  id: number
  uuid: string
  username: string
  email: string
  created_at: string
  updated_at: string
}

export type UserWrite = {
  username: string
  email: string
}

export type UserPatch = Partial<UserWrite>

export type Book = {
  id: number
  uuid: string
  title: string
  author: string
  isbn: string | null
  created_at: string
  updated_at: string
}

export type BookWrite = {
  title: string
  author: string
  isbn?: string | null
}

export type BookPatch = {
  title?: string
  author?: string
  isbn?: string | null
}

export type DocumentType = "dni" | "passport" | "other"

export type Person = {
  id: number
  uuid: string
  first_name: string
  last_name: string
  document_type: DocumentType
  document_number: string
  date_of_birth: string
  email: string | null
  phone: string | null
  created_at: string
  updated_at: string
}

export type PersonWrite = {
  first_name: string
  last_name: string
  document_type: DocumentType
  document_number: string
  date_of_birth: string
  email?: string | null
  phone?: string | null
}

export type PersonPatch = Partial<PersonWrite>

export type MembershipCategory = "active" | "cadet" | "lifetime" | "adherent"
export type MembershipStatus = "pending" | "active" | "suspended" | "cancelled"

export type Membership = {
  id: number
  uuid: string
  person_id: number
  category: MembershipCategory
  category_name: string
  membership_number: string
  status: MembershipStatus
  started_on: string
  ended_on: string | null
  created_at: string
  updated_at: string
}

export type MembershipWrite = {
  person_id: number
  category: MembershipCategory
  membership_number: string
  status?: MembershipStatus
  started_on: string
  ended_on?: string | null
}

export type MembershipPatch = Partial<MembershipWrite>

export type FacilityType = "tennis" | "padel" | "football" | "basketball" | "pool" | "social"
export type FacilityStatus = "available" | "maintenance" | "closed"

export type Facility = {
  id: number
  uuid: string
  name: string
  facility_type: FacilityType
  status: FacilityStatus
  capacity: number
  slot_minutes: number
  parent_id: number | null
  created_at: string
  updated_at: string
}

export type FacilityWrite = {
  name: string
  facility_type: FacilityType
  status?: FacilityStatus
  capacity: number
  slot_minutes: number
  parent_id?: number | null
}

export type FacilityPatch = Partial<FacilityWrite>

export type BookingStatus = "pending" | "confirmed" | "cancelled"

export type BookingPerson = {
  id: number
  first_name: string
  last_name: string
}

export type Booking = {
  id: number
  uuid: string
  person_id: number
  person?: BookingPerson
  facility_id: number
  start_at: string
  end_at: string
  status: BookingStatus
  price: string
  created_at: string
  updated_at: string
}

export type BookingListParams = PageParams & {
  sort?: string
  id?: number
  facility_id?: number
  person_id?: number
  status?: BookingStatus
  price?: string
  start_at?: string
  start_at__gte?: string
  start_at__lt?: string
  end_at?: string
  end_at__gte?: string
  end_at__lt?: string
  from?: string
  to?: string
}

export type FacilityPrice = {
  id: number
  uuid: string
  category: MembershipCategory
  category_name: string
  facility_type: FacilityType
  amount: string
  valid_from: string
  valid_to: string | null
  created_at: string
  updated_at: string
}

export type FacilityPriceWrite = {
  category: MembershipCategory
  facility_type: FacilityType
  amount: string
  valid_from: string
}

export type FacilityPriceListParams = PageParams & {
  facility_type?: FacilityType
  category?: MembershipCategory
  current?: boolean
}
