'use client'

import TableCell from '@mui/material/TableCell'
import TableRow from '@mui/material/TableRow'
import type { Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

export type ProductTableHeadRowProps = {
  headCellSx: SxProps<Theme>
  actionsCellSx?: SxProps<Theme>
}

export function ProductTableHeadRow({ headCellSx, actionsCellSx }: ProductTableHeadRowProps) {
  const headSx = Array.isArray(headCellSx) ? headCellSx : [headCellSx]
  const actionsSx = actionsCellSx ? (Array.isArray(actionsCellSx) ? actionsCellSx : [actionsCellSx]) : []

  return (
    <TableRow>
      <TableCell component="th" scope="col" sx={[...headSx, { minWidth: 280 }]}>
        Producto / Detalles
      </TableCell>
      <TableCell component="th" scope="col" sx={[...headSx, { minWidth: 180 }]}>
        Vendedor
      </TableCell>
      <TableCell component="th" scope="col" sx={[...headSx, { width: 140 }]}>
        Precio
      </TableCell>
      <TableCell component="th" scope="col" sx={[...headSx, { width: 220 }]}>
        Estado
      </TableCell>
      <TableCell
        component="th"
        scope="col"
        align="right"
        sx={[...headSx, ...actionsSx, { width: 140 }]}
      >
        Acciones
      </TableCell>
    </TableRow>
  )
}

