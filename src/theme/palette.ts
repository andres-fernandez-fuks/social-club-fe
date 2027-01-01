export type ChartPalette = {
  1: string
  2: string
  3: string
  4: string
}

export type SidebarPalette = {
  background: string
  backgroundEnd: string
  text: string
  hover: string
  activeBackground: string
  activeText: string
  brand: string
  brandBackground: string
}

export type TablePalette = {
  background: string
  header: string
  headerText: string
  stripe: string
  hover: string
  border: string
}

export type ChipPalette = Record<"amber" | "sky" | "violet" | "mint" | "slate" | "rose", string>

export type SchemePalette = {
  chip: ChipPalette
  table: TablePalette
  primary: { main: string; contrastText: string }
  secondary: { main: string; contrastText: string }
  error: { main: string }
  warning: { main: string }
  info: { main: string }
  success: { main: string }
  background: { default: string; paper: string }
  text: { primary: string; secondary: string }
  divider: string
  action: { hover: string }
  link: string
  chart: ChartPalette
  sidebar: SidebarPalette
}

export const palettes: Record<"light" | "dark", SchemePalette> = {
  light: {
    chip: {
      amber: "#895000",
      sky: "#155599",
      violet: "#6a2ca4",
      mint: "#006443",
      slate: "#444e61",
      rose: "#a81538",
    },
    table: {
      background: "#ffffff",
      header: "#eef1f6",
      headerText: "#48556b",
      stripe: "#f8f9fc",
      hover: "#e9effb",
      border: "rgba(23, 37, 61, 0.09)",
    },
    primary: { main: "#3f51b5", contrastText: "#ffffff" },
    secondary: { main: "#5c6bc0", contrastText: "#ffffff" },
    error: { main: "#d32f2f" },
    warning: { main: "#ed6c02" },
    info: { main: "#0288d1" },
    success: { main: "#2e7d32" },
    background: { default: "#f4f6f8", paper: "#ffffff" },
    text: { primary: "#1f2937", secondary: "#4b5563" },
    divider: "#e5e7eb",
    action: { hover: "#eef1f6" },
    link: "#3f51b5",
    chart: {
      1: "#2563eb",
      2: "#dc2626",
      3: "#16a34a",
      4: "#ca8a04",
    },
    sidebar: {
      background: "#0057FF",
      backgroundEnd: "#0036E0",
      text: "#ffffff",
      hover: "#0046D6",
      activeBackground: "#0038B8",
      activeText: "#ffffff",
      brand: "#ffffff",
      brandBackground: "#0038B8",
    },
  },
  dark: {
    chip: {
      amber: "#ffda78",
      sky: "#94daff",
      violet: "#e1baff",
      mint: "#6ff3ba",
      slate: "#d0d5e0",
      rose: "#ffb4bd",
    },
    table: {
      background: "#323447",
      header: "#2b2d40",
      headerText: "#b8bed4",
      stripe: "#37394d",
      hover: "#404359",
      border: "rgba(255, 255, 255, 0.06)",
    },
    primary: { main: "#1a73e8", contrastText: "#ffffff" },
    secondary: { main: "#ea6ad6", contrastText: "#1e1e2f" },
    error: { main: "#fd5d93" },
    warning: { main: "#ff8d72" },
    info: { main: "#64b5f6" },
    success: { main: "#00f2c3" },
    background: { default: "#1e1e2f", paper: "#27293d" },
    text: { primary: "#ffffff", secondary: "#c5c5d2" },
    divider: "#3a3d52",
    action: { hover: "#32344a" },
    link: "#64b5f6",
    chart: {
      1: "#3b82f6",
      2: "#ef4444",
      3: "#22c55e",
      4: "#eab308",
    },
    sidebar: {
      background: "#0057FF",
      backgroundEnd: "#0036E0",
      text: "#ffffff",
      hover: "#0046D6",
      activeBackground: "#0038B8",
      activeText: "#ffffff",
      brand: "#ffffff",
      brandBackground: "#0038B8",
    },
  },
}
