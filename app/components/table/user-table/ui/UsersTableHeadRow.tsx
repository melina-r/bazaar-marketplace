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
            Perfil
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
            & usuario
          </Typography>
        </Stack>
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 200 }}>
        Email
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 120 }}>
        DNI
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 160 }}>
        Ubicación
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 140 }}>
        Alta
      </TableCell>
      <TableCell component="th" scope="col" align="right" sx={{ ...headCellSx, width: 120 }}>
        Acciones
      </TableCell>
    </TableRow>
  )
}

