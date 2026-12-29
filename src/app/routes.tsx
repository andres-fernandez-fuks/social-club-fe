import type { ReactNode } from "react"
import { BooksPage } from "../pages/BooksPage.tsx"
import { DashboardPage } from "../pages/DashboardPage.tsx"
import { FacilitiesPage } from "../pages/FacilitiesPage.tsx"
import { LoansPage } from "../pages/LoansPage.tsx"
import { MembershipsPage } from "../pages/MembershipsPage.tsx"
import { PersonsPage } from "../pages/PersonsPage.tsx"

export const appName = "Admin"
export const adminBase = "/admin"
export const homePath = "/admin/dashboard"

export type AppRoute = {
  label: string
  path: string
  element: ReactNode
}

export const routes: AppRoute[] = [
  {
    label: "Dashboard",
    path: homePath,
    element: <DashboardPage />,
  },
  {
    label: "Persons",
    path: "/admin/persons",
    element: <PersonsPage />,
  },
  {
    label: "Memberships",
    path: "/admin/memberships",
    element: <MembershipsPage />,
  },
  {
    label: "Facilities",
    path: "/admin/facilities",
    element: <FacilitiesPage />,
  },
  {
    label: "Books",
    path: "/admin/books",
    element: <BooksPage />,
  },
  {
    label: "Loans",
    path: "/admin/loans",
    element: <LoansPage />,
  },
]

export function findCurrentRoute(pathname: string) {
  return routes
    .filter((route) => pathname === route.path || pathname.startsWith(`${route.path}/`))
    .sort((left, right) => right.path.length - left.path.length)[0]
}
