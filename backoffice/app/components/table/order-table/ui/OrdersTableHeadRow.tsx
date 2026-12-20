'use client'

import TableCell from '@mui/material/TableCell'
import TableRow from '@mui/material/TableRow'
import type { Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import { useTranslations } from '@/app/i18n/use-translations'

export type OrdersTableHeadRowProps = {
  headCellSx: SxProps<Theme>
}

export function OrdersTableHeadRow({ headCellSx }: OrdersTableHeadRowProps) {
  const { t } = useTranslations()

  return (
    <TableRow>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 80 }}>
        {t('orders.table.columns.id')}
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 180 }}>
        {t('orders.table.columns.buyer')}
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 120 }}>
        {t('orders.table.columns.total')}
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 120 }}>
        {t('orders.table.columns.status')}
      </TableCell>
      <TableCell component="th" scope="col" sx={{ ...headCellSx, minWidth: 130 }}>
        {t('orders.table.columns.date')}
      </TableCell>
      <TableCell component="th" scope="col" align="right" sx={{ ...headCellSx, minWidth: 80 }}>
        {t('orders.table.columns.actions')}
      </TableCell>
    </TableRow>
  )
}
