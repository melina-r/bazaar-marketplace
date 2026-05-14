'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

import { ConnectionErrorPanel } from '@/app/components/ConnectionErrorPanel'
import { UsersTable } from '@/app/components/table/user-table/UsersTable'
import { UsersTableToolbar } from '@/app/components/table/user-table/ui'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { effectiveDirectoryTotalForSearchMismatch } from '@/app/lib/query/directory-list-effective-total'
import { directoryPaginationPageCount } from '@/app/lib/query/directory-pagination-page-count'
import { BFF_ADMIN_USER_PROFILES_LIST } from '@/app/lib/query/bff-paths'
import { useUserProfiles } from '@/app/lib/query/use-admin-user-profiles-directory'
import type { AdminUserProfileRow } from '@/app/lib/user-profiles-gateway-response'

export type UsersDirectoryProps = {
  /** Pedido del admin para alternar el estado del usuario (abrirá el modal de confirmación). */
  onAdminStatusActionClick?: (user: AdminUserProfileRow) => void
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

type DirectoryBodyKind = 'error' | 'empty' | 'table'

function buildUserProfilesListUrl(
  page: number,
  pageSize: number,
  debouncedSearch: string,
): { url: string; hasActiveSearch: boolean } {
  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  })
  const term = debouncedSearch.trim()
  let hasActiveSearch = false
  if (term) {
    hasActiveSearch = true
    if (term.includes('@')) qs.set('email', term)
    else qs.set('name', term)
  }
  return { url: `${BFF_ADMIN_USER_PROFILES_LIST}?${qs.toString()}`, hasActiveSearch }
}

/**
 * Pantalla/sección “Usuarios” (directorio): header + toolbar (filtros + actualizar) + tabla con paginado.
 * La tabla en sí vive en `UsersTable` (sin toolbar).
 */
export function UsersDirectory({ onAdminStatusActionClick }: UsersDirectoryProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  const [page, setPage] = useState(1)
  const pageSizeParam = 5
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [prevDebouncedSearch, setPrevDebouncedSearch] = useState(debouncedSearch)

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(searchInput), 350)
    return () => clearTimeout(id)
  }, [searchInput])

  if (debouncedSearch !== prevDebouncedSearch) {
    setPrevDebouncedSearch(debouncedSearch)
    if (page !== 1) setPage(1)
  }

  const searchStableForClamp = debouncedSearch === prevDebouncedSearch

  const { url: endpoint, hasActiveSearch } = useMemo(
    () => buildUserProfilesListUrl(page, pageSizeParam, debouncedSearch),
    [page, pageSizeParam, debouncedSearch],
  )

  const directory = useUserProfiles(endpoint)

  const pageSize = directory.serverPageSize
  const rowCount = directory.allRows.length

  const effectiveTotal = useMemo(
    () =>
      effectiveDirectoryTotalForSearchMismatch({
        hasActiveSearch,
        serverTotal: directory.serverTotal,
        rowCount,
        page,
        pageSize,
      }),
    [hasActiveSearch, directory.serverTotal, rowCount, page, pageSize],
  )

  const pageCount = directoryPaginationPageCount({
    serverTotalRows: effectiveTotal,
    pageSize,
    currentPage: page,
    rowCountOnPage: rowCount,
  })
  const viewPage = Math.min(Math.max(1, page), pageCount)

  if (searchStableForClamp && directory.loaded && !directory.fetching) {
    if (rowCount === 0 && page > 1) {
      setPage(1)
    } else if (page > pageCount) {
      setPage(pageCount)
    }
  }

  const paginatedRows = directory.allRows
  const denominator = effectiveTotal

  const bodyLoading = !directory.loaded || directory.fetching

  const bodyKind = useMemo((): DirectoryBodyKind => {
    if (directory.error) return 'error'
    if (directory.loaded && directory.allRows.length === 0) return 'empty'
    return 'table'
  }, [directory.error, directory.loaded, directory.allRows.length])

  const alertSx = {
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    alignItems: 'center',
    '& .MuiAlert-message': { width: '100%' },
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
        Perfiles de usuario registrados en la plataforma. Podés filtrar por nombre o email (coincide con el gateway).
      </Typography>
    </Stack>
  )

  const toolbar = !directory.error ? (
    <UsersTableToolbar
      loaded={directory.loaded}
      fetching={directory.fetching}
      onRefresh={directory.refresh}
      nc={nc}
      searchValue={searchInput}
      onSearchChange={setSearchInput}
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
    case 'empty':
      body = (
        <Alert severity="info" role="status" sx={alertSx} variant="outlined">
          {hasActiveSearch
            ? 'No hay usuarios que coincidan con la búsqueda. Probá con otro nombre o email.'
            : 'No hay usuarios para mostrar.'}
        </Alert>
      )
      break
    default:
      body = (
        <UsersTable
          rows={paginatedRows}
          pageSize={pageSize}
          pageCount={pageCount}
          viewPage={viewPage}
          denominator={denominator}
          onPageChange={setPage}
          onAdminStatusActionClick={onAdminStatusActionClick}
          bodyLoading={bodyLoading}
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
