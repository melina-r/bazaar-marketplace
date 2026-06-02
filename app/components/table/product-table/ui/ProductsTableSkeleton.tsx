'use client'

import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import type { Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import { TablePaginationFooter } from '@/app/components/table/TablePaginationFooter'
import { useTranslations } from '@/app/i18n/use-translations'
import { ProductTableHeadRow } from '@/app/components/table/product-table/ui/ProductTableHeadRow'

export type ProductsTableSkeletonProps = {
  headCellSx: SxProps<Theme>
  /** Coincide con `pageSize` del listado: filas skeleton y “Mostrando X de …”. */
  shownCount?: number
  /** Total para el footer (visual). */
  totalCount?: number
}

export function ProductsTableSkeleton({ headCellSx, shownCount = 5, totalCount = 142 }: ProductsTableSkeletonProps) {
  const { t } = useTranslations()
  const rowCount = Math.max(1, shownCount)
  const pageCount = Math.max(1, Math.ceil(Math.max(0, totalCount) / rowCount))

  return (
    <TableContainer component={Paper} elevation={0} sx={{ bgcolor: 'background.default', border: 0, boxShadow: 'none' }}>
      <Table
        size="medium"
        aria-label={t('products.directory.loadingTableAriaLabel')}
        aria-busy="true"
        sx={{ borderCollapse: 'separate', borderSpacing: '0 14px' }}
      >
        <TableHead>
          <ProductTableHeadRow headCellSx={headCellSx} />
        </TableHead>
        <TableBody>
          {Array.from({ length: rowCount }, (_, i) => (
            <TableRow
              key={i}
              sx={{
                filter: `drop-shadow(0 10px 20px rgba(49, 49, 42, 0.06))`,
                '& td': {
                  py: 2.25,
                  bgcolor: '#fff',
                  borderTop: `1px solid rgba(220, 192, 186, 0.65)`,
                  borderBottom: `1px solid rgba(220, 192, 186, 0.65)`,
                },
                '& td:first-of-type': {
                  borderTopLeftRadius: 18,
                  borderBottomLeftRadius: 18,
                  pl: 2.25,
                  borderLeft: `1px solid rgba(220, 192, 186, 0.65)`,
                },
                '& td:last-of-type': {
                  borderTopRightRadius: 18,
                  borderBottomRightRadius: 18,
                  pr: 2.25,
                  borderRight: `1px solid rgba(220, 192, 186, 0.65)`,
                },
              }}
            >
              <TableCell>
                <Stack direction="row" spacing={1.75} alignItems="center">
                  <Skeleton variant="rounded" width={56} height={56} animation="wave" sx={{ borderRadius: 3 }} />
                  <Stack spacing={0.7} sx={{ minWidth: 0, flex: 1 }}>
                    <Skeleton variant="rounded" width="62%" height={18} animation="wave" />
                    <Skeleton variant="rounded" width="42%" height={14} animation="wave" />
                  </Stack>
                </Stack>
              </TableCell>
              <TableCell>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <Skeleton variant="circular" width={28} height={28} animation="wave" />
                  <Skeleton variant="rounded" width={120} height={16} animation="wave" />
                </Stack>
              </TableCell>
              <TableCell>
                <Skeleton variant="rounded" width={90} height={18} animation="wave" />
              </TableCell>
              <TableCell>
                <Skeleton variant="rounded" width={150} height={28} animation="wave" sx={{ borderRadius: 999 }} />
              </TableCell>
              <TableCell align="right">
                <Stack direction="row" spacing={1} justifyContent="flex-end">
                  <Skeleton variant="circular" width={34} height={34} animation="wave" />
                  <Skeleton variant="circular" width={34} height={34} animation="wave" />
                </Stack>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <TablePaginationFooter
        shownCount={rowCount}
        totalCount={totalCount}
        itemLabel={t('products.directory.paginationItemLabel')}
        pageCount={pageCount}
        page={1}
        onPageChange={() => {}}
      />
    </TableContainer>
  )
}

