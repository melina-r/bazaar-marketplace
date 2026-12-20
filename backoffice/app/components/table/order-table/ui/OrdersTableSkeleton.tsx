'use client'

import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableRow from '@mui/material/TableRow'
import { alpha, type Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

type StitchNamedColors = Theme['stitch']['namedColors']

const DEFAULT_SKELETON_ROWS = 10

export type OrdersTableBodySkeletonProps = {
  nc: StitchNamedColors
  skeletonBarSx: SxProps<Theme>
  rowCount?: number
}

export function OrdersTableBodySkeleton({ nc, skeletonBarSx, rowCount = DEFAULT_SKELETON_ROWS }: OrdersTableBodySkeletonProps) {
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
            <Skeleton variant="rounded" width={52} height={18} animation="wave" sx={skeletonBarSx} />
          </TableCell>
          <TableCell>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Skeleton variant="circular" width={40} height={40} animation="wave" sx={skeletonBarSx} />
              <Stack spacing={0.5} sx={{ flex: 1 }}>
                <Skeleton variant="rounded" width="60%" height={14} animation="wave" sx={skeletonBarSx} />
                <Skeleton variant="rounded" width="40%" height={12} animation="wave" sx={skeletonBarSx} />
              </Stack>
            </Stack>
          </TableCell>
          <TableCell>
            <Skeleton variant="rounded" width={90} height={18} animation="wave" sx={skeletonBarSx} />
          </TableCell>
          <TableCell>
            <Skeleton variant="rounded" width={88} height={28} animation="wave" sx={{ ...skeletonBarSx, borderRadius: 999 }} />
          </TableCell>
          <TableCell>
            <Skeleton variant="rounded" width={110} height={18} animation="wave" sx={skeletonBarSx} />
          </TableCell>
          <TableCell align="right">
            <Skeleton variant="circular" width={32} height={32} animation="wave" sx={{ ...skeletonBarSx, ml: 'auto' }} />
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  )
}

export type OrdersTableSkeletonProps = {
  nc: StitchNamedColors
  skeletonBarSx: SxProps<Theme>
  rowCount?: number
}

export function OrdersTableSkeletonFooter({ nc, skeletonBarSx }: { nc: StitchNamedColors; skeletonBarSx: SxProps<Theme> }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 16px',
        borderTop: `1px solid ${alpha(nc.outline_variant as string, 1)}`,
        backgroundColor: alpha(nc.surface_container as string, 0.35),
        gap: 8,
      }}
    >
      <Skeleton variant="rounded" width={220} height={18} animation="wave" sx={skeletonBarSx} />
      <div style={{ display: 'flex', gap: 8 }}>
        {[40, 40, 40, 40].map((w, i) => (
          <Skeleton key={i} variant="rounded" width={w} height={36} animation="wave" sx={{ ...skeletonBarSx, borderRadius: 4 }} />
        ))}
      </div>
    </div>
  )
}
