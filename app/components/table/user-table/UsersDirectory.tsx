'use client'

import { useMemo, useState, type ReactNode } from 'react'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { ConnectionErrorPanel } from '@/app/components/ConnectionErrorPanel'
import { UsersTable } from '@/app/components/table/user-table/UsersTable'
import { UsersTableSkeleton, UsersTableToolbar } from '@/app/components/table/user-table/ui'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { BFF_ADMIN_USER_PROFILES_LIST } from '@/app/lib/query/bff-paths'
import { useUserProfiles } from '@/app/lib/query/use-admin-user-profiles-directory'
import type { AdminUserProfileRow } from '@/app/lib/user-profiles-gateway-response'

export type UsersDirectoryProps = {
  onViewUser?: (user: AdminUserProfileRow) => void
  onMoreActions?: (user: AdminUserProfileRow) => void
}

const USERS_LIST_ERROR_DESCRIPTION =
  'No pudimos cargar la lista de usuarios en este momento. Por favor, verificá tu conexión a internet o intentá nuevamente.'

const eyebrowSx = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.2em',
  color: 'primary.main',
}

type DirectoryBodyKind = 'error' | 'loading' | 'empty' | 'table'

/**
 * Pantalla/sección “Usuarios” (directorio): header + toolbar (filtros + actualizar) + tabla con paginado.
 * La tabla en sí vive en `UsersTable` (sin toolbar).
 */
export function UsersDirectory({ onViewUser, onMoreActions }: UsersDirectoryProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  const [page, setPage] = useState(1)
  const pageSizeParam = 4

  const endpoint = useMemo(
    () => `${BFF_ADMIN_USER_PROFILES_LIST}?page=${page}&pageSize=${pageSizeParam}`,
    [page, pageSizeParam],
  )
  const directory = useUserProfiles(endpoint)

  const pageSize = directory.serverPageSize
  const pageCount = Math.max(1, Math.ceil(Math.max(directory.serverTotal, directory.allRows.length) / pageSize))
  const viewPage = Math.min(Math.max(1, page), pageCount)

  const paginatedRows = directory.allRows
  const denominator = Math.max(directory.serverTotal, directory.allRows.length)

  const bodyKind = useMemo((): DirectoryBodyKind => {
    if (directory.error) return 'error'
    if (!directory.loaded) return 'loading'
    if (directory.allRows.length === 0) return 'empty'
    return 'table'
  }, [directory.error, directory.loaded, directory.allRows.length])

  const alertSx = {
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    alignItems: 'center',
    '& .MuiAlert-message': { width: '100%' },
  }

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

  const skeletonBarSx = {
    bgcolor: alpha(nc.outline_variant, 0.55),
    transform: 'none',
    '&::after': { background: `linear-gradient(90deg, transparent, ${alpha(nc.primary, 0.08)}, transparent)` },
  }

  const pageHeader = (
    <Stack spacing={1}>
      <Typography component="span" sx={eyebrowSx}>
        Directorio
      </Typography>
      <Typography component="h2" variant="h4" sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.03em' }}>
        Usuarios
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 560 }}>
        Perfiles de usuario registrados en la plataforma.
      </Typography>
    </Stack>
  )

  const toolbar = !directory.error ? (
    <UsersTableToolbar
      loaded={directory.loaded}
      fetching={directory.fetching}
      onRefresh={directory.refresh}
      nc={nc}
    />
  ) : null

  let body: ReactNode
  switch (bodyKind) {
    case 'error': {
      const detail = directory.error ?? 'Error desconocido'
      body = (
        <ConnectionErrorPanel
          technicalDetail={detail}
          onRetry={directory.refresh}
          description={USERS_LIST_ERROR_DESCRIPTION}
        />
      )
      break
    }
    case 'loading':
      body = (
        <UsersTableSkeleton
          nc={nc}
          tablePaperSx={tablePaperSx}
          headCellSx={headCellSx}
          skeletonBarSx={skeletonBarSx}
        />
      )
      break
    case 'empty':
      body = (
        <Alert severity="info" role="status" sx={alertSx} variant="outlined">
          No hay usuarios para mostrar.
        </Alert>
      )
      break
    default:
      body = (
        <UsersTable
          rows={paginatedRows}
          pageCount={pageCount}
          viewPage={viewPage}
          denominator={denominator}
          onPageChange={setPage}
          onViewUser={onViewUser}
          onMoreActions={onMoreActions}
        />
      )
  }

  return (
    <Box
      sx={{
        bgcolor: 'background.default',
        color: 'text.primary',
        width: '100%',
        py: { xs: 2, sm: 3 },
      }}
    >
      <Stack spacing={3}>
        {pageHeader}
        {toolbar}
        {body}
      </Stack>
    </Box>
  )
}

