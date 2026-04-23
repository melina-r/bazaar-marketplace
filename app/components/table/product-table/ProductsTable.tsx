'use client'

import Stack from '@mui/material/Stack'
import type { Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import { ProductsTableData } from '@/app/components/table/product-table/ui/ProductsTableData'

export type ProductsTableProps = {
  rows: AdminProductRow[]
  totalCount: number
  pageSize: number
  page: number
  onPageChange: (page: number) => void
  onViewProduct?: (product: AdminProductRow) => void
  onSecondaryActionClick?: (product: AdminProductRow) => void
  headCellSx: SxProps<Theme>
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
}: ProductsTableProps) {
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize))
  const viewPage = Math.min(Math.max(1, page), pageCount)

  const start = (viewPage - 1) * pageSize
  const paginatedRows = rows.slice(start, start + pageSize)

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

