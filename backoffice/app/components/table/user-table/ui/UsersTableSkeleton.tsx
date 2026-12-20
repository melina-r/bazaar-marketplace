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
import { alpha, type Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import { UsersTableHeadRow } from '@/app/components/table/user-table/ui/UsersTableHeadRow'
import { useTranslations } from '@/app/i18n/use-translations'

type StitchNamedColors = Theme['stitch']['namedColors']

const DEFAULT_SKELETON_ROWS = 5

export type UsersTableBodySkeletonProps = {
  nc: StitchNamedColors
  skeletonBarSx: SxProps<Theme>
  /** Filas placeholder en el tbody. */
  rowCount?: number
}

/** Solo filas de carga (para mantener cabecera + pie de paginación visibles). */
export function UsersTableBodySkeleton({ nc, skeletonBarSx, rowCount = DEFAULT_SKELETON_ROWS }: UsersTableBodySkeletonProps) {
  return (
    <TableBody aria-busy="true">
      {Array.from({ length: rowCount }, (_, i) => (
        <TableRow
          key={i}
          sx={{
            '&:last-of-type td': { borderBottom: 0 },
            '& td': { borderColor: nc.outline_variant, py: 2, bgcolor: nc.surface_container_lowest },
          }}
        >
          <TableCell>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Skeleton variant="circular" width={48} height={48} animation="wave" sx={skeletonBarSx} />
              <Stack spacing={0.75} flex={1} minWidth={0}>
                <Skeleton variant="rounded" width="72%" height={18} animation="wave" sx={skeletonBarSx} />
                <Skeleton variant="rounded" width="52%" height={14} animation="wave" sx={skeletonBarSx} />
              </Stack>
            </Stack>
          </TableCell>
          <TableCell>
            <Skeleton variant="rounded" width="70%" height={16} animation="wave" sx={skeletonBarSx} />
          </TableCell>
          <TableCell>
            <Skeleton variant="rounded" width="88%" height={18} animation="wave" sx={skeletonBarSx} />
          </TableCell>
          <TableCell>
            <Skeleton variant="rounded" width={96} height={18} animation="wave" sx={skeletonBarSx} />
          </TableCell>
          <TableCell>
            <Skeleton variant="rounded" width={76} height={28} animation="wave" sx={{ ...skeletonBarSx, borderRadius: 999 }} />
          </TableCell>
          <TableCell>
            <Skeleton variant="rounded" width={100} height={18} animation="wave" sx={skeletonBarSx} />
          </TableCell>
          <TableCell align="right">
            <Stack direction="row" spacing={1} justifyContent="flex-end">
              <Skeleton variant="rounded" width={36} height={36} animation="wave" sx={{ ...skeletonBarSx, borderRadius: 1 }} />
              <Skeleton variant="rounded" width={36} height={36} animation="wave" sx={{ ...skeletonBarSx, borderRadius: 1 }} />
            </Stack>
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  )
}

export type UsersTableSkeletonProps = {
  nc: StitchNamedColors
  tablePaperSx: SxProps<Theme>
  headCellSx: SxProps<Theme>
  skeletonBarSx: SxProps<Theme>
}

export function UsersTableSkeleton({ nc, tablePaperSx, headCellSx, skeletonBarSx }: UsersTableSkeletonProps) {
  const { t } = useTranslations()
  const skeletonFooter = (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      alignItems="center"
      justifyContent="space-between"
      sx={{
        px: 2,
        py: 2,
        borderTop: `1px solid ${nc.outline_variant}`,
        bgcolor: alpha(nc.surface_container, 0.35),
      }}
    >
      <Skeleton variant="rounded" width={220} height={18} animation="wave" sx={skeletonBarSx} />
      <Stack direction="row" spacing={1}>
        {[40, 40, 40, 40].map((w, i) => (
          <Skeleton key={i} variant="rounded" width={w} height={36} animation="wave" sx={{ ...skeletonBarSx, borderRadius: 1 }} />
        ))}
      </Stack>
    </Stack>
  )

  return (
    <TableContainer component={Paper} elevation={0} sx={tablePaperSx}>
      <Table aria-label={t('users.directory.loadingTableAriaLabel')} aria-busy="true" size="medium">
        <TableHead>
          <UsersTableHeadRow headCellSx={headCellSx} />
        </TableHead>
        <UsersTableBodySkeleton nc={nc} skeletonBarSx={skeletonBarSx} />
      </Table>
      {skeletonFooter}
    </TableContainer>
  )
}
