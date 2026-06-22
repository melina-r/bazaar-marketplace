'use client'

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import FilterAltOffRounded from '@mui/icons-material/FilterAltOffRounded'
import Inventory2Rounded from '@mui/icons-material/Inventory2Rounded'
import SearchOffRounded from '@mui/icons-material/SearchOffRounded'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import { useTheme } from '@mui/material/styles'

import { ConnectionErrorPanel } from '@/app/components/ConnectionErrorPanel'
import { EmptyState } from '@/app/components/EmptyState'
import { PageHeader } from '@/app/components/PageHeader'
import { DirectoryTableToolbar } from '@/app/components/table/DirectoryTableToolbar'
import { useTranslations } from '@/app/i18n/use-translations'
import type { TranslationKey } from '@/app/i18n/messages/types'
import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import { ProductsTable } from '@/app/components/table/product-table/ProductsTable'
import { ProductsTableSkeleton } from '@/app/components/table/product-table/ui/ProductsTableSkeleton'
import { applySellerProfilesToProductRows } from '@/app/lib/products/product-seller-profiles'
import { buildAdminProductsListUrl } from '@/app/lib/query/admin-directory-urls'
import { effectiveDirectoryTotalForSearchMismatch } from '@/app/lib/query/directory-list-effective-total'
import { BFF_ADMIN_PRODUCTS_LIST } from '@/app/lib/query/bff-paths'
import { useDirectoryDebouncedSearch } from '@/app/lib/query/use-directory-debounced-search'
import { useProducts } from '@/app/lib/query/use-admin-products-directory'
import { useSellerProfilesLookup } from '@/app/lib/query/use-seller-profiles-lookup'

export const PRODUCTS_DIRECTORY_DEFAULT_ENDPOINT = BFF_ADMIN_PRODUCTS_LIST

export type ProductListFilter = 'all' | 'active' | 'disabled' | 'out_of_stock'

const PRODUCT_FILTER_KEYS = {
  all: 'products.table.filters.all',
  active: 'products.table.filters.active',
  disabled: 'products.table.filters.disabled',
  out_of_stock: 'products.table.filters.outOfStock',
} as const satisfies Record<ProductListFilter, TranslationKey>

type SharedDirectoryProps = {
  pageSize?: number
  onViewProduct?: (product: AdminProductRow) => void
  onSecondaryActionClick?: (product: AdminProductRow) => void
}

export type ProductsDirectoryRemoteProps = SharedDirectoryProps & {
  listEndpoint: string
}

export type ProductsDirectoryStaticProps = SharedDirectoryProps & {
  rows: AdminProductRow[]
  totalCount: number
  simulateInitialLoadingMs?: number
  simulateRefreshLoadingMs?: number
}

export type ProductsDirectoryProps = ProductsDirectoryRemoteProps | ProductsDirectoryStaticProps

function isRemoteProps(p: ProductsDirectoryProps): p is ProductsDirectoryRemoteProps {
  return 'listEndpoint' in p && typeof p.listEndpoint === 'string' && p.listEndpoint.length > 0
}

function filterStaticRows(rows: AdminProductRow[], filter: ProductListFilter, searchTerm: string): AdminProductRow[] {
  const term = searchTerm.trim().toLowerCase()
  return rows.filter((row) => {
    if (filter === 'active' && row.status !== 'active') return false
    if (filter === 'disabled' && row.status !== 'disabled_by_admin' && row.status !== 'paused_by_seller') return false
    if (filter === 'out_of_stock' && row.status !== 'out_of_stock') return false
    if (term && !row.name.toLowerCase().includes(term)) return false
    return true
  })
}

export function ProductsDirectory(props: ProductsDirectoryProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()
  const isRemote = isRemoteProps(props)

  const pageSizeStatic = props.pageSize ?? 5
  const remotePageSize = isRemote ? (props.pageSize ?? 5) : pageSizeStatic

  const { searchInput, setSearchInput, debouncedSearch, page, setPage } = useDirectoryDebouncedSearch()
  const [staticFilter, setStaticFilter] = useState<ProductListFilter>('all')

  const { url: remoteEndpoint, hasActiveSearch } = useMemo(
    () =>
      isRemote
        ? buildAdminProductsListUrl({
            page,
            pageSize: remotePageSize,
            titleQuery: debouncedSearch,
          })
        : { url: '', hasActiveSearch: false },
    [isRemote, page, remotePageSize, debouncedSearch],
  )

  const directory = useProducts(remoteEndpoint, {
    enabled: isRemote,
  })

  const [staticLoaded, setStaticLoaded] = useState(() =>
    isRemote ? true : (props.simulateInitialLoadingMs ?? 0) === 0,
  )
  const [staticFetching, setStaticFetching] = useState(false)

  const simulateInitialLoadingMs = !isRemote ? (props.simulateInitialLoadingMs ?? 0) : 0
  const simulateRefreshLoadingMs = !isRemote ? (props.simulateRefreshLoadingMs ?? 0) : 0

  const staticRefresh = useCallback(() => {
    if (simulateRefreshLoadingMs <= 0) return
    setStaticFetching(true)
    window.setTimeout(() => setStaticFetching(false), simulateRefreshLoadingMs)
  }, [simulateRefreshLoadingMs])

  useEffect(() => {
    if (isRemote) return
    if (simulateInitialLoadingMs <= 0) return
    if (staticLoaded) return
    const id = window.setTimeout(() => setStaticLoaded(true), simulateInitialLoadingMs)
    return () => window.clearTimeout(id)
  }, [isRemote, simulateInitialLoadingMs, staticLoaded])

  const baseRows = isRemote ? directory.allRows : props.rows
  const dataLoaded = isRemote ? directory.loaded : staticLoaded
  const dataError = isRemote ? directory.error : null
  const dataFetching = isRemote ? directory.fetching : staticFetching

  const sellerIds = useMemo(
    () => baseRows.map((row) => row.sellerId).filter((id): id is string => Boolean(id?.trim())),
    [baseRows],
  )
  const sellerProfilesById = useSellerProfilesLookup(isRemote ? sellerIds : [])
  const rowsWithSellers = useMemo(
    () => applySellerProfilesToProductRows(baseRows, sellerProfilesById),
    [baseRows, sellerProfilesById],
  )

  const staticSearchTerm = isRemote ? '' : debouncedSearch
  const staticHasActiveSearch = !isRemote && staticSearchTerm.length > 0
  const staticHasActiveFilter = !isRemote && staticFilter !== 'all'

  const visibleRows = useMemo(() => {
    if (isRemote) return rowsWithSellers
    return filterStaticRows(rowsWithSellers, staticFilter, staticSearchTerm)
  }, [isRemote, rowsWithSellers, staticFilter, staticSearchTerm])

  const effectivePageSize = isRemote ? directory.serverPageSize : pageSizeStatic

  const effectiveTotal = useMemo(() => {
    if (!isRemote) {
      if (staticHasActiveFilter || staticHasActiveSearch) return visibleRows.length
      return (props as ProductsDirectoryStaticProps).totalCount
    }
    return effectiveDirectoryTotalForSearchMismatch({
      hasActiveSearch,
      serverTotal: directory.serverTotal,
      rowCount: visibleRows.length,
      page,
      pageSize: effectivePageSize,
    })
  }, [
    isRemote,
    props,
    hasActiveSearch,
    staticHasActiveFilter,
    staticHasActiveSearch,
    directory.serverTotal,
    visibleRows.length,
    page,
    effectivePageSize,
  ])

  const paginatedRows = isRemote
    ? visibleRows
    : visibleRows.slice((page - 1) * effectivePageSize, page * effectivePageSize)

  const headCellSx = {
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: '0.14em',
    textTransform: 'uppercase' as const,
    color: 'text.secondary',
    bgcolor: theme.palette.background.default,
    borderBottom: 0,
    px: 2.25,
    py: 0.75,
  }

  const statusOptions = useMemo(
    () =>
      (['all', 'active', 'disabled', 'out_of_stock'] as const).map((value) => ({
        value,
        label: t(PRODUCT_FILTER_KEYS[value]),
      })),
    [t],
  )

  const pageHeader = (
    <PageHeader
      eyebrow={t('products.directory.eyebrow')}
      title={t('products.directory.title')}
      subtitle={t('products.directory.subtitle')}
    />
  )

  const toolbar = !dataError ? (
    <DirectoryTableToolbar
      loaded={dataLoaded}
      fetching={dataFetching}
      onRefresh={isRemote ? directory.refresh : staticRefresh}
      refreshLabel={t('products.table.refresh')}
      nc={nc}
      search={{
        value: searchInput,
        onChange: setSearchInput,
        placeholder: t('products.table.search.placeholder'),
        ariaLabel: t('products.table.search.aria'),
        clearAria: t('products.table.search.clear'),
      }}
      select={
        isRemote
          ? undefined
          : {
              value: staticFilter,
              onChange: (value) => {
                setStaticFilter(value as ProductListFilter)
                setPage(1)
              },
              label: t('common.directoryToolbar.status'),
              ariaLabel: t('products.table.filters.aria'),
              options: statusOptions,
            }
      }
    />
  ) : null

  const bodyKind = useMemo((): 'error' | 'loading' | 'empty' | 'emptySearch' | 'emptyFilter' | 'table' => {
    if (dataError) return 'error'
    if (!dataLoaded) return 'loading'
    if (isRemote && baseRows.length === 0 && !hasActiveSearch) return 'empty'
    if (!isRemote && (props as ProductsDirectoryStaticProps).rows.length === 0) return 'empty'
    if (visibleRows.length === 0 && (hasActiveSearch || staticHasActiveSearch)) return 'emptySearch'
    if (visibleRows.length === 0 && staticHasActiveFilter) return 'emptyFilter'
    if (visibleRows.length === 0) return 'empty'
    return 'table'
  }, [
    dataError,
    dataLoaded,
    isRemote,
    baseRows.length,
    hasActiveSearch,
    staticHasActiveSearch,
    staticHasActiveFilter,
    visibleRows.length,
    props,
  ])

  let body: ReactNode
  switch (bodyKind) {
    case 'error': {
      const detail = dataError ?? t('products.directory.unknownError')
      body = (
        <ConnectionErrorPanel
          technicalDetail={detail}
          onRetry={directory.refresh}
          description={t('products.directory.listErrorDescription')}
        />
      )
      break
    }
    case 'loading':
      body = (
        <ProductsTableSkeleton
          headCellSx={headCellSx}
          shownCount={effectivePageSize}
          totalCount={isRemote ? effectiveTotal : (props as ProductsDirectoryStaticProps).totalCount}
        />
      )
      break
    case 'emptySearch':
      body = (
        <EmptyState
          icon={<SearchOffRounded />}
          title={t('products.directory.emptySearch')}
          description={t('common.emptyState.filteredDescription')}
          action={
            <Button variant="outlined" color="primary" onClick={() => setSearchInput('')}>
              {t('common.emptyState.clearSearch')}
            </Button>
          }
        />
      )
      break
    case 'emptyFilter':
      body = (
        <EmptyState
          icon={<FilterAltOffRounded />}
          title={t('products.directory.emptyFilter')}
          description={t('common.emptyState.filteredDescription')}
          action={
            <Button
              variant="outlined"
              color="primary"
              onClick={() => {
                setStaticFilter('all')
                setPage(1)
              }}
            >
              {t('common.emptyState.clearFilters')}
            </Button>
          }
        />
      )
      break
    case 'empty':
      body = (
        <EmptyState
          icon={<Inventory2Rounded />}
          title={t('products.directory.empty')}
          description={t('common.emptyState.defaultDescription')}
        />
      )
      break
    default:
      body = (
        <ProductsTable
          rows={paginatedRows}
          totalCount={effectiveTotal}
          pageSize={effectivePageSize}
          page={page}
          onPageChange={setPage}
          onViewProduct={props.onViewProduct}
          onSecondaryActionClick={props.onSecondaryActionClick}
          headCellSx={headCellSx}
          paginationMode={isRemote ? 'server' : 'client'}
        />
      )
  }

  return (
    <Box sx={{ width: '100%', bgcolor: 'background.default', color: 'text.primary', py: { xs: 2, sm: 3 } }}>
      <Stack spacing={3}>
        {pageHeader}
        {toolbar}
        {body}
      </Stack>
    </Box>
  )
}
