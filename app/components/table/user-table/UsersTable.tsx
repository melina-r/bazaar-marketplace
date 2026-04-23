'use client'

import Stack from '@mui/material/Stack'
import { useTheme } from '@mui/material/styles'

import {
  UsersTableData,
} from '@/app/components/table/user-table/ui'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import type { AdminUserRow } from '@/app/lib/users-gateway-response'

export type { AdminUserRow, ParsedUsersGateway } from '@/app/lib/users-gateway-response'
export { parseUsersGatewayResponse, parseUsersPayload } from '@/app/lib/users-gateway-response'

export type UsersTableProps = {
  rows: AdminUserRow[]
  pageCount: number
  viewPage: number
  denominator: number
  onPageChange: (page: number) => void
  onViewUser?: (user: AdminUserRow) => void
  onMoreActions?: (user: AdminUserRow) => void
}

/**
 * Tabla “pura” de usuarios (sin toolbar): render + paginado.
 * El toolbar/filtros viven fuera (p. ej. `UsersDirectory`).
 */
export function UsersTable({
  rows,
  pageCount,
  viewPage,
  denominator,
  onPageChange,
  onViewUser,
  onMoreActions,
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
        pageCount={pageCount}
        viewPage={viewPage}
        denominator={denominator}
        onPageChange={onPageChange}
        onViewUser={onViewUser}
        onMoreActions={onMoreActions}
        theme={theme}
        nc={nc}
        tablePaperSx={tablePaperSx}
        headCellSx={headCellSx}
      />
    </Stack>
  )
}
