'use client'

import Stack from '@mui/material/Stack'
import { useTheme } from '@mui/material/styles'

import {
  UsersTableData,
} from '@/app/components/table/user-table/ui'
import { tableHeadCellSx, tablePaperSx } from '@/app/components/table/table-styles'
import type { AdminUserProfileRow } from '@/app/lib/user-profiles-gateway-response'

export type UsersTableProps = {
  rows: AdminUserProfileRow[]
  /** Filas por página (misma que pide el BFF); alinea el skeleton con la tabla cargada. */
  pageSize: number
  pageCount: number
  viewPage: number
  denominator: number
  onPageChange: (page: number) => void
  /** Acción única por fila: alternar `adminStatus` (bloquear/desbloquear) abriendo el modal. */
  onAdminStatusActionClick?: (user: AdminUserProfileRow) => void
  bodyLoading?: boolean
}

/**
 * Tabla “pura” de usuarios (sin toolbar): render + paginado.
 * El toolbar/filtros viven fuera (p. ej. `UsersDirectory`).
 */
export function UsersTable({
  rows,
  pageSize,
  pageCount,
  viewPage,
  denominator,
  onPageChange,
  onAdminStatusActionClick,
  bodyLoading = false,
}: UsersTableProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <Stack spacing={2}>
      <UsersTableData
        rows={rows}
        pageSize={pageSize}
        pageCount={pageCount}
        viewPage={viewPage}
        denominator={denominator}
        onPageChange={onPageChange}
        onAdminStatusActionClick={onAdminStatusActionClick}
        bodyLoading={bodyLoading}
        theme={theme}
        nc={nc}
        tablePaperSx={tablePaperSx(theme)}
        headCellSx={tableHeadCellSx(theme)}
      />
    </Stack>
  )
}
