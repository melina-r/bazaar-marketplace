'use client'

import Stack from '@mui/material/Stack'
import TableCell from '@mui/material/TableCell'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import type { Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import { useTranslations } from '@/app/i18n/use-translations'

export type UsersTableHeadRowProps = {
  headCellSx: SxProps<Theme>
}

export function UsersTableHeadRow({ headCellSx }: UsersTableHeadRowProps) {
  const { t } = useTranslations()

  return (
    <TableRow>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 240 }}>
        <Stack spacing={0.35}>
          <Typography component="span" sx={{ font: 'inherit', color: 'inherit' }}>
            {t('users.table.columns.profile')}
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
            {t('users.table.columns.profileSub')}
          </Typography>
        </Stack>
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 200 }}>
        {t('users.table.columns.userId')}
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 200 }}>
        {t('users.table.columns.email')}
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 120 }}>
        {t('users.table.columns.dni')}
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 160 }}>
        {t('users.table.columns.location')}
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 140 }}>
        {t('users.table.columns.registered')}
      </TableCell>
      <TableCell component="th" scope="col" align="right" sx={{ ...headCellSx, width: 120 }}>
        {t('users.table.columns.actions')}
      </TableCell>
    </TableRow>
  )
}
