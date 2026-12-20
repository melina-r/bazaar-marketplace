'use client'

import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import type { Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import { mobileFooterWrapperSx } from '@/app/components/table/table-styles'
import { TablePaginationFooter } from '@/app/components/table/TablePaginationFooter'
import { useTranslations } from '@/app/i18n/use-translations'
import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import { ProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import { ProductMobileCard } from '@/app/components/table/product-table/ui/ProductMobileCard'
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
  const { t } = useTranslations()
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true })

  const footer = (
    <TablePaginationFooter
      shownCount={rows.length}
      totalCount={totalCount}
      itemLabel={t('products.directory.paginationItemLabel')}
      pageCount={pageCount}
      page={page}
      onPageChange={onPageChange}
    />
  )

  if (isMobile) {
    return (
      <Box>
        <Stack spacing={1.5}>
          {rows.map((p) => (
            <ProductMobileCard
              key={p.id}
              product={p}
              onViewProduct={onViewProduct}
              onSecondaryActionClick={onSecondaryActionClick}
            />
          ))}
        </Stack>
        <Box sx={mobileFooterWrapperSx(theme)}>{footer}</Box>
      </Box>
    )
  }

  return (
    <TableContainer component={Paper} elevation={0} sx={{ bgcolor: 'background.default', border: 0, boxShadow: 'none' }}>
      <Table
        size="medium"
        aria-label={t('products.directory.tableAriaLabel')}
        sx={{
          borderCollapse: 'separate',
          borderSpacing: '0 14px',
          minWidth: 720,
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

      {footer}
    </TableContainer>
  )
}

