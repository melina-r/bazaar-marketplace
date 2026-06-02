'use client'

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

import { ConnectionErrorPanel } from '@/app/components/ConnectionErrorPanel'
import { useTranslations } from '@/app/i18n/use-translations'
import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import { ProductsTable } from '@/app/components/table/product-table/ProductsTable'
import { ProductsTableSkeleton } from '@/app/components/table/product-table/ui/ProductsTableSkeleton'
import { ProductsTableToolbar, type ProductListFilter } from '@/app/components/table/product-table/ui/ProductsTableToolbar'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { applySellerProfilesToProductRows } from '@/app/lib/products/product-seller-profiles'
import { BFF_ADMIN_PRODUCTS_LIST } from '@/app/lib/query/bff-paths'
import { useProducts } from '@/app/lib/query/use-admin-products-directory'
import { useSellerProfilesLookup } from '@/app/lib/query/use-seller-profiles-lookup'

export const PRODUCTS_DIRECTORY_DEFAULT_ENDPOINT = BFF_ADMIN_PRODUCTS_LIST

type SharedDirectoryProps = {
  pageSize?: number
  onViewProduct?: (product: AdminProductRow) => void
  onSecondaryActionClick?: (product: AdminProductRow) => void
}

export type ProductsDirectoryRemoteProps = SharedDirectoryProps & {
  /** Carga datos desde el BFF (misma URL en dev y prod). */
  listEndpoint: string
}

export type ProductsDirectoryStaticProps = SharedDirectoryProps & {
  rows: AdminProductRow[]
  totalCount: number
  /** Solo para stories/demos: simula un loader inicial. */
  simulateInitialLoadingMs?: number
  /** Solo para stories/demos: simula loader al refrescar. */
  simulateRefreshLoadingMs?: number
}

export type ProductsDirectoryProps = ProductsDirectoryRemoteProps | ProductsDirectoryStaticProps

function isRemoteProps(p: ProductsDirectoryProps): p is ProductsDirectoryRemoteProps {
  return 'listEndpoint' in p && typeof p.listEndpoint === 'string' && p.listEndpoint.length > 0
}

const eyebrowSx = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.2em',
  color: 'primary.main',
}

export function ProductsDirectory(props: ProductsDirectoryProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()
  const isRemote = isRemoteProps(props)

  const pageSizeStatic = props.pageSize ?? 5

  const [filter, setFilter] = useState<ProductListFilter>('all')
  const [page, setPage] = useState(1)

  const remotePageSize = isRemote ? (props.pageSize ?? 5) : pageSizeStatic

  const listEndpointWithQuery = useMemo(() => {
    if (!isRemoteProps(props)) return ''
    const base = props.listEndpoint
    const qs = new URLSearchParams({ page: String(page), pageSize: String(remotePageSize) })
    const join = base.includes('?') ? '&' : '?'
    return `${base}${join}${qs.toString()}`
  }, [props, page, remotePageSize])

  const directory = useProducts(listEndpointWithQuery, {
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
  const baseTotal = isRemote ? directory.serverTotal : props.totalCount
  const effectivePageSize = isRemote ? directory.serverPageSize : pageSizeStatic

  const sellerIds = useMemo(
    () => baseRows.map((row) => row.sellerId).filter((id): id is string => Boolean(id?.trim())),
    [baseRows],
  )
  const sellerProfilesById = useSellerProfilesLookup(isRemote ? sellerIds : [])
  const rowsWithSellers = useMemo(
    () => applySellerProfilesToProductRows(baseRows, sellerProfilesById),
    [baseRows, sellerProfilesById],
  )

  const dataLoaded = isRemote ? directory.loaded : staticLoaded
  const dataError = isRemote ? directory.error : null
  const dataFetching = isRemote ? directory.fetching : staticFetching

  const filteredRows = useMemo(() => {
    if (filter === 'active') return rowsWithSellers.filter((p) => p.status === 'active')
    if (filter === 'disabled') {
      return rowsWithSellers.filter(
        (p) => p.status === 'disabled_by_admin' || p.status === 'paused_by_seller',
      )
    }
    if (filter === 'out_of_stock') return rowsWithSellers.filter((p) => p.status === 'out_of_stock')
    return rowsWithSellers
  }, [rowsWithSellers, filter])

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

  const alertSx = {
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    alignItems: 'center',
    '& .MuiAlert-message': { width: '100%' },
  }

  const pageHeader = (
    <Stack spacing={1}>
      <Typography component="span" sx={eyebrowSx}>
        {t('products.directory.eyebrow')}
      </Typography>
      <Typography component="h2" variant="h4" sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.03em' }}>
        {t('products.directory.title')}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 560 }}>
        {t('products.directory.subtitle')}
      </Typography>
    </Stack>
  )

  const toolbar = !dataError ? (
    <ProductsTableToolbar
      loaded={dataLoaded}
      fetching={dataFetching}
      filter={filter}
      onFilter={(next) => {
        setFilter(next)
        setPage(1)
      }}
      onRefresh={isRemote ? directory.refresh : staticRefresh}
      nc={nc}
    />
  ) : null

  const bodyKind = useMemo((): 'error' | 'loading' | 'empty' | 'emptyFilter' | 'table' => {
    if (dataError) return 'error'
    if (!dataLoaded) return 'loading'
    if (baseRows.length === 0) return 'empty'
    if (filteredRows.length === 0) return 'emptyFilter'
    return 'table'
  }, [dataError, dataLoaded, baseRows.length, filteredRows.length])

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
      body = <ProductsTableSkeleton headCellSx={headCellSx} shownCount={effectivePageSize} totalCount={baseTotal} />
      break
    case 'empty':
      body = (
        <Alert severity="info" role="status" sx={alertSx} variant="outlined">
          {t('products.directory.empty')}
        </Alert>
      )
      break
    case 'emptyFilter':
      body = (
        <Alert severity="info" role="status" sx={alertSx} variant="outlined">
          {t('products.directory.emptyFilter')}
        </Alert>
      )
      break
    default:
      body = (
        <ProductsTable
          rows={filteredRows}
          totalCount={baseTotal}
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
