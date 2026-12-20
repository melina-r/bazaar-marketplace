'use client'

import TableCell from '@mui/material/TableCell'
import TableRow from '@mui/material/TableRow'
import type { Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import { useTranslations } from '@/app/i18n/use-translations'

export type ProductTableHeadRowProps = {
  headCellSx: SxProps<Theme>
  actionsCellSx?: SxProps<Theme>
}

export function ProductTableHeadRow({ headCellSx, actionsCellSx }: ProductTableHeadRowProps) {
  const { t } = useTranslations()
  const headSx = Array.isArray(headCellSx) ? headCellSx : [headCellSx]
  const actionsSx = actionsCellSx ? (Array.isArray(actionsCellSx) ? actionsCellSx : [actionsCellSx]) : []

  return (
    <TableRow>
      <TableCell component="th" scope="col" sx={[...headSx, { minWidth: 280 }]}>
        {t('products.table.columns.productDetails')}
      </TableCell>
      <TableCell component="th" scope="col" sx={[...headSx, { minWidth: 180 }]}>
        {t('products.table.columns.seller')}
      </TableCell>
      <TableCell component="th" scope="col" sx={[...headSx, { width: 140 }]}>
        {t('products.table.columns.price')}
      </TableCell>
      <TableCell component="th" scope="col" sx={[...headSx, { width: 220 }]}>
        {t('products.table.columns.status')}
      </TableCell>
      <TableCell
        component="th"
        scope="col"
        align="right"
        sx={[...headSx, ...actionsSx, { width: 140 }]}
      >
        {t('products.table.columns.actions')}
      </TableCell>
    </TableRow>
  )
}
