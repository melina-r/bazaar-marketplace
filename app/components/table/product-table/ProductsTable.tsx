'use client'

import Stack from '@mui/material/Stack'
import type { Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import { ProductsTableData } from '@/app/components/table/product-table/ui/ProductsTableData'
import { directoryPaginationPageCount } from '@/app/lib/query/directory-pagination-page-count'

export type ProductsTableProps = {
  rows: AdminProductRow[]
  totalCount: number
  pageSize: number
  page: number
  onPageChange: (page: number) => void
  onViewProduct?: (product: AdminProductRow) => void
  onSecondaryActionClick?: (product: AdminProductRow) => void
  headCellSx: SxProps<Theme>
  /** `server`: `rows` ya es la página pedida al BFF (no se re-slicea). */
  paginationMode?: 'client' | 'server'
}

export function ProductsTable({
  rows,
  totalCount,
  pageSize,
  page,
  onPageChange,
  onViewProduct,
  onSecondaryActionClick,
  headCellSx,
  paginationMode = 'client',
}: ProductsTableProps) {
  const serverPageCount = Math.max(1, Math.ceil(totalCount / pageSize))
  const pageCount =
    paginationMode === 'server'
      ? directoryPaginationPageCount({
          serverTotalRows: totalCount,
          pageSize,
          currentPage: page,
          rowCountOnPage: rows.length,
        })
      : serverPageCount
  const viewPage = Math.min(Math.max(1, page), pageCount)

  const start = (viewPage - 1) * pageSize
  const paginatedRows =
    paginationMode === 'server' ? rows : rows.slice(start, start + pageSize)

  return (
    <Stack spacing={2.5}>
      <ProductsTableData
        rows={paginatedRows}
        totalCount={totalCount}
        pageCount={pageCount}
        page={viewPage}
        onPageChange={onPageChange}
        onViewProduct={onViewProduct}
        onSecondaryActionClick={onSecondaryActionClick}
        headCellSx={headCellSx}
      />
    </Stack>
  )
}

