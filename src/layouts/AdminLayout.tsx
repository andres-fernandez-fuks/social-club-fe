import { AdminAccount } from "../components/AdminAccount.tsx"
import { useEffect, useState, type ReactNode } from "react"
import Collapse from "@mui/material/Collapse"
import ExpandMore from "@mui/icons-material/ExpandMore"
import { NavLink, Outlet, useLocation } from "react-router"
import { ColorModeToggle } from "../components/ColorModeToggle.tsx"
import {
  appName,
  findCurrentRoute,
  navigation,
  type AppRoute,
  type NavGroup,
} from "../app/routes.tsx"
import "./AdminLayout.css"

function SidebarLink({ route, icon }: { route: AppRoute; icon?: ReactNode }) {
  return (
    <NavLink
      to={route.path}
      className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
    >
      {icon}
      {route.menuLabel ?? route.label}
    </NavLink>
  )
}

function SidebarGroup({
  group,
  icon,
  current,
}: {
  group: NavGroup
  icon: ReactNode
  current?: AppRoute
}) {
  const storageKey = "admin.sidebar." + group.id
  const active = current && group.children.includes(current)
  const [expanded, setExpanded] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === "true"
    } catch {
      return false
    }
  })
  const location = useLocation()
  const [collapsedAt, setCollapsedAt] = useState<typeof location>()
  const open = expanded || Boolean(active && collapsedAt !== location)
  function toggle() {
    setExpanded(!open)
    setCollapsedAt(open && active ? location : undefined)
    try {
      localStorage.setItem(storageKey, String(!open))
    } catch {
      // Navigation still works when browser storage is disabled.
    }
  }
  return (
    <div>
      <button
        type="button"
        className={active && !open ? "nav-link active" : "nav-link"}
        aria-expanded={open}
        aria-controls={group.id}
        onClick={toggle}
      >
        {icon}
        {group.label}
        <ExpandMore className="nav-chevron" fontSize="small" />
      </button>
      <Collapse in={open} id={group.id} timeout={180}>
        <div className="nav-children" inert={!open}>
          {group.children.map((route) => (
            <SidebarLink key={route.path} route={route} />
          ))}
        </div>
      </Collapse>
    </div>
  )
}

export function AdminLayout() {
  const location = useLocation()
  const current = findCurrentRoute(location.pathname)

  useEffect(() => {
    document.title = current ? `${current.label} · ${appName}` : appName
  }, [current])

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <p className="brand">{appName}</p>
        <nav aria-label="Main">
          {navigation.map((item) => {
            const icon = <item.icon fontSize="small" />
            return "children" in item ? (
              <SidebarGroup key={item.id} group={item} icon={icon} current={current} />
            ) : (
              <SidebarLink key={item.path} route={item} icon={icon} />
            )
          })}
        </nav>
      </aside>
      <div className="admin-main">
        <header className="topbar">
          <p className="topbar-title">{current?.label ?? appName}</p>
          <AdminAccount />
          <ColorModeToggle />
        </header>
        <main className="content">
          <div className="content-inner">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
