import type { ReactNode } from "react"
import DashboardOutlined from "@mui/icons-material/DashboardOutlined"
import EventOutlined from "@mui/icons-material/EventOutlined"
import PeopleOutlined from "@mui/icons-material/PeopleOutlined"
import SportsTennisOutlined from "@mui/icons-material/SportsTennisOutlined"
import AccountBalanceWalletOutlined from "@mui/icons-material/AccountBalanceWalletOutlined"
import { BookingsPage } from "../pages/BookingsPage.tsx"
import { DashboardPage } from "../pages/DashboardPage.tsx"
import { EarningsPage } from "../pages/EarningsPage.tsx"
import { FacilitiesPage } from "../pages/FacilitiesPage.tsx"
import { MaintenancePage } from "../pages/MaintenancePage.tsx"
import { MembershipsPage } from "../pages/MembershipsPage.tsx"
import { PersonsPage } from "../pages/PersonsPage.tsx"
import { PricesPage } from "../pages/PricesPage.tsx"
import { StaffPage } from "../pages/StaffPage.tsx"

export const appName = "Admin"
export const adminBase = "/admin"
export const homePath = "/admin/dashboard"

export type AppRoute = {
  menuLabel?: string
  label: string
  path: string
  element: ReactNode
}

export type NavGroup = { id: string; label: string; children: AppRoute[] }
type NavItem = (AppRoute | NavGroup) & { icon: typeof DashboardOutlined }

export const navigation: NavItem[] = [
  {
    icon: DashboardOutlined,
    label: "Dashboard",
    path: homePath,
    element: <DashboardPage />,
  },
  {
    icon: EventOutlined,
    label: "Bookings",
    path: "/admin/bookings",
    element: <BookingsPage />,
  },
  {
    id: "people",
    label: "People",
    icon: PeopleOutlined,
    children: [
      {
        label: "Persons",
        path: "/admin/persons",
        element: <PersonsPage />,
      },
      {
        label: "Members",
        path: "/admin/memberships",
        element: <MembershipsPage />,
      },
      { label: "Staff", path: "/admin/staff", element: <StaffPage /> },
    ],
  },
  {
    icon: SportsTennisOutlined,
    id: "facilities",
    label: "Facilities",
    children: [
      {
        label: "Facilities",
        menuLabel: "Overview",
        path: "/admin/facilities",
        element: <FacilitiesPage />,
      },
      { label: "Maintenance", path: "/admin/maintenance", element: <MaintenancePage /> },
    ],
  },
  {
    id: "finances",
    label: "Finances",
    icon: AccountBalanceWalletOutlined,
    children: [
      { label: "Overview", path: "/admin/earnings", element: <EarningsPage /> },
      { label: "Pricing", path: "/admin/prices", element: <PricesPage /> },
    ],
  },
]

export const routes = navigation.flatMap((item) => ("children" in item ? item.children : [item]))

export function findCurrentRoute(pathname: string) {
  return routes
    .filter((route) => pathname === route.path || pathname.startsWith(`${route.path}/`))
    .sort((left, right) => right.path.length - left.path.length)[0]
}
