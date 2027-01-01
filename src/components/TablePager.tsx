import TablePagination from "@mui/material/TablePagination"
import { PAGE_SIZE, type PaginationProps } from "../library/pagination.ts"

export function TablePager({ page, count, setPage }: PaginationProps) {
  if (count <= PAGE_SIZE) return null
  return (
    <TablePagination
      component="div"
      count={count}
      page={page - 1}
      onPageChange={(_, next) => setPage(next + 1)}
      rowsPerPage={PAGE_SIZE}
      rowsPerPageOptions={[PAGE_SIZE]}
    />
  )
}
