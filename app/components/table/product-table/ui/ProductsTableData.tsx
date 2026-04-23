'use client'

import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import type { Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import { TablePaginationFooter } from '@/app/components/table/TablePaginationFooter'
import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import { ProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import { ProductTableHeadRow } from '@/app/components/table/product-table/ui/ProductTableHeadRow'

export type ProductsTableDataProps = {
  rows: AdminProductRow[]
  totalCount: number
  pageCount: number
  page: number
  onPageChange: (page: number) => void
  onViewProduct?: (product: AdminProductRow) => void
  onSecondaryActionClick?: (product: AdminProductRow) => void
  headCellSx: SxProps<Theme>
}

export function ProductsTableData({
  rows,
  totalCount,
  pageCount,
  page,
  onPageChange,
  onViewProduct,
  onSecondaryActionClick,
  headCellSx,
}: ProductsTableDataProps) {
  return (
    <TableContainer component={Paper} elevation={0} sx={{ bgcolor: 'background.default', border: 0, boxShadow: 'none' }}>
      <Table
        size="medium"
        aria-label="Tabla de productos del backoffice"
        sx={{
          borderCollapse: 'separate',
          borderSpacing: '0 14px',
        }}
      >
        <TableHead>
          <ProductTableHeadRow headCellSx={headCellSx} />
        </TableHead>
        <TableBody>
          {rows.map((p) => (
            <ProductRow key={p.id} product={p} onViewProduct={onViewProduct} onSecondaryActionClick={onSecondaryActionClick} />
          ))}
        </TableBody>
      </Table>

      <TablePaginationFooter
        shownCount={rows.length}
        totalCount={totalCount}
        itemLabel="piezas curadas"
        pageCount={pageCount}
        page={page}
        onPageChange={onPageChange}
      />
    </TableContainer>
  )
}

