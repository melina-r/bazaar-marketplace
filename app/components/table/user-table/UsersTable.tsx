'use client'

import Stack from '@mui/material/Stack'
import { useTheme } from '@mui/material/styles'

import {
  UsersTableData,
} from '@/app/components/table/user-table/ui'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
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

  const headCellSx = {
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: '0.14em',
    textTransform: 'uppercase' as const,
    color: 'primary.main',
    bgcolor: nc.surface_container,
    borderBottom: `1px solid ${nc.outline_variant}`,
    py: 1.75,
    fontFamily: theme.typography.button.fontFamily,
  }

  const tablePaperSx = {
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    boxShadow: theme.stitch.editorialShadow,
    bgcolor: nc.surface_container_lowest,
    border: `1px solid ${nc.outline_variant}`,
    overflow: 'hidden' as const,
  }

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
        tablePaperSx={tablePaperSx}
        headCellSx={headCellSx}
      />
    </Stack>
  )
}
