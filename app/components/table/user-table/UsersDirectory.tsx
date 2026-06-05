'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'

import GroupRounded from '@mui/icons-material/GroupRounded'
import SearchOffRounded from '@mui/icons-material/SearchOffRounded'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import { useTheme } from '@mui/material/styles'

import { ConnectionErrorPanel } from '@/app/components/ConnectionErrorPanel'
import { EmptyState } from '@/app/components/EmptyState'
import { PageHeader } from '@/app/components/PageHeader'
import { UsersTable } from '@/app/components/table/user-table/UsersTable'
import { UsersTableToolbar } from '@/app/components/table/user-table/ui'
import { useTranslations } from '@/app/i18n/use-translations'
import { effectiveDirectoryTotalForSearchMismatch } from '@/app/lib/query/directory-list-effective-total'
import { directoryPaginationPageCount } from '@/app/lib/query/directory-pagination-page-count'
import { BFF_ADMIN_USER_PROFILES_LIST } from '@/app/lib/query/bff-paths'
import { useUserProfiles } from '@/app/lib/query/use-admin-user-profiles-directory'
import type { AdminUserProfileRow } from '@/app/lib/user-profiles-gateway-response'

export type UsersDirectoryProps = {
  /** Pedido del admin para alternar el estado del usuario (abrirá el modal de confirmación). */
  onAdminStatusActionClick?: (user: AdminUserProfileRow) => void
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
  const { t } = useTranslations()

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

  const pageHeader = (
    <PageHeader
      eyebrow={t('users.directory.eyebrow')}
      title={t('users.directory.title')}
      subtitle={t('users.directory.subtitle')}
    />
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
      const detail = directory.error ?? t('users.directory.unknownError')
      body = (
        <ConnectionErrorPanel
          technicalDetail={detail}
          onRetry={directory.refresh}
          description={t('users.directory.listErrorDescription')}
        />
      )
      break
    }
    case 'empty':
      body = hasActiveSearch ? (
        <EmptyState
          icon={<SearchOffRounded />}
          title={t('users.directory.emptySearch')}
          description={t('common.emptyState.filteredDescription')}
          action={
            <Button variant="outlined" color="primary" onClick={() => setSearchInput('')}>
              {t('common.emptyState.clearSearch')}
            </Button>
          }
        />
      ) : (
        <EmptyState
          icon={<GroupRounded />}
          title={t('users.directory.empty')}
          description={t('common.emptyState.defaultDescription')}
        />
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
