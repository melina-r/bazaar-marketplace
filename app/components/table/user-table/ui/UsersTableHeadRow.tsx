'use client'

import Stack from '@mui/material/Stack'
import TableCell from '@mui/material/TableCell'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import type { Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

export type UsersTableHeadRowProps = {
  headCellSx: SxProps<Theme>
}

export function UsersTableHeadRow({ headCellSx }: UsersTableHeadRowProps) {
  return (
    <TableRow>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 240 }}>
        <Stack spacing={0.35}>
          <Typography component="span" sx={{ font: 'inherit', color: 'inherit' }}>
            Usuario
          </Typography>
          <Typography
            component="span"
            sx={{
              fontSize: 9,
              fontWeight: 800,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: 'primary.main',
              opacity: 0.9,
            }}
          >
            & detalle
          </Typography>
        </Stack>
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 140 }}>
        Rol asignado
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, width: 120 }}>
        Estado
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 120 }}>
        Última actividad
      </TableCell>
      <TableCell component="th" scope="col" align="right" sx={{ ...headCellSx, width: 120 }}>
        Acciones
      </TableCell>
    </TableRow>
  )
}

