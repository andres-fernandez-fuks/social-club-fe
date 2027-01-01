import { createTheme } from "@mui/material/styles"
import type {} from "@mui/material/themeCssVarsAugmentation"
import {
  palettes,
  type ChartPalette,
  type ChipPalette,
  type SidebarPalette,
  type TablePalette,
} from "./theme/palette.ts"

declare module "@mui/material/styles" {
  interface Palette {
    chip: ChipPalette
    table: TablePalette
    chart: ChartPalette
    link: string
    sidebar: SidebarPalette
  }

  interface PaletteOptions {
    chip?: ChipPalette
    table?: TablePalette
    chart?: ChartPalette
    link?: string
    sidebar?: SidebarPalette
  }
}

export const theme = createTheme({
  cssVariables: {
    colorSchemeSelector: "data-mui-color-scheme",
  },
  colorSchemes: {
    light: { palette: palettes.light },
    dark: { palette: palettes.dark },
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'system-ui, "Segoe UI", Roboto, sans-serif',
  },
  components: {
    MuiTableContainer: {
      styleOverrides: {
        root: {
          boxSizing: "border-box",
          borderRadius: 12,
          border: "1px solid var(--mui-palette-table-border)",
          backgroundColor: "var(--mui-palette-table-background)",
          backgroundImage: "none",
          boxShadow: "0 2px 6px rgba(0, 0, 0, 0.06)",
          overflowX: "auto",
        },
      },
    },
    MuiTableBody: {
      styleOverrides: {
        root: {
          "& > .MuiTableRow-root": {
            transition: "background-color 150ms ease",
            "&:nth-of-type(even)": { backgroundColor: "var(--mui-palette-table-stripe)" },
            "&:hover": { backgroundColor: "var(--mui-palette-table-hover)" },
          },
        },
      },
    },
    MuiTablePagination: {
      styleOverrides: {
        root: {
          backgroundColor: "var(--mui-palette-table-header)",
          display: "flex",
          justifyContent: "center",
        },
        toolbar: { "&&": { minHeight: 52, paddingLeft: 0 } },
      },
    },
    MuiTableCell: {
      defaultProps: {
        align: "center",
      },
      styleOverrides: {
        root: {
          borderBottom: "none",
          textAlign: "center",
          verticalAlign: "middle",
          fontVariantNumeric: "tabular-nums",
          fontSize: "0.875rem",
          paddingBlock: 10,
          height: 54,
          boxSizing: "border-box",
        },
        head: {
          backgroundColor: "var(--mui-palette-table-header)",
          color: "var(--mui-palette-table-headerText)",
          fontSize: "0.75rem",
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          height: 48,
          "& .MuiInputBase-root": { textTransform: "none", letterSpacing: "normal" },
        },
      },
    },
    MuiButton: {
      variants: [
        {
          props: { variant: "text", color: "primary" },
          style: ({ theme }) => ({
            color: theme.vars?.palette.link ?? theme.palette.link,
          }),
        },
        {
          props: { variant: "outlined", color: "primary" },
          style: ({ theme }) => ({
            color: theme.vars?.palette.link ?? theme.palette.link,
            borderColor: theme.vars?.palette.link ?? theme.palette.link,
          }),
        },
      ],
    },
  },
})
