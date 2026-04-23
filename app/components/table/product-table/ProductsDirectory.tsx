'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import { ProductsTable } from '@/app/components/table/product-table/ProductsTable'
import { ProductsTableSkeleton } from '@/app/components/table/product-table/ui/ProductsTableSkeleton'
import { ProductsTableToolbar, type ProductListFilter } from '@/app/components/table/product-table/ui/ProductsTableToolbar'

export type ProductsDirectoryProps = {
  rows: AdminProductRow[]
  totalCount: number
  pageSize?: number
  onViewProduct?: (product: AdminProductRow) => void
  onSecondaryActionClick?: (product: AdminProductRow) => void
  /** Solo para stories/demos: simula un loader inicial. */
  simulateInitialLoadingMs?: number
  /** Solo para stories/demos: simula loader al refrescar. */
  simulateRefreshLoadingMs?: number
}

const eyebrowSx = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.2em',
  color: 'primary.main',
}

export function ProductsDirectory({
  rows,
  totalCount,
  pageSize = 3,
  onViewProduct,
  onSecondaryActionClick,
  simulateInitialLoadingMs = 0,
  simulateRefreshLoadingMs = 0,
}: ProductsDirectoryProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  const [filter, setFilter] = useState<ProductListFilter>('all')
  const [page, setPage] = useState(1)
  const [loaded, setLoaded] = useState(() => simulateInitialLoadingMs === 0)
  const [fetching, setFetching] = useState(false)

  const refresh = useCallback(() => {
    if (simulateRefreshLoadingMs <= 0) return
    setFetching(true)
    window.setTimeout(() => setFetching(false), simulateRefreshLoadingMs)
  }, [simulateRefreshLoadingMs])

  useEffect(() => {
    if (simulateInitialLoadingMs <= 0) return
    if (loaded) return
    const id = window.setTimeout(() => setLoaded(true), simulateInitialLoadingMs)
    return () => window.clearTimeout(id)
  }, [loaded, simulateInitialLoadingMs])

  const filteredRows = useMemo(() => {
    if (filter === 'active') return rows.filter((p) => p.status === 'active')
    if (filter === 'disabled') return rows.filter((p) => p.status !== 'active')
    if (filter === 'out_of_stock') return rows.filter((p) => p.status === 'disabled_by_seller')
    return rows
  }, [rows, filter])

  const pageHeader = (
    <Stack spacing={1}>
      <Typography component="span" sx={eyebrowSx}>
        Inventario
      </Typography>
      <Typography component="h2" variant="h4" sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.03em' }}>
        Productos
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 560 }}>
        Estado, curaduría y acciones sobre el catálogo.
      </Typography>
    </Stack>
  )

  return (
    <Box sx={{ width: '100%', bgcolor: 'background.default', color: 'text.primary', py: { xs: 2, sm: 3 } }}>
      <Stack spacing={3}>
        {pageHeader}
        <ProductsTableToolbar
          loaded={loaded}
          fetching={fetching}
          filter={filter}
          onFilter={(next) => {
            setFilter(next)
            setPage(1)
          }}
          onRefresh={refresh}
          nc={nc}
        />
        {loaded ? (
          <ProductsTable
            rows={filteredRows}
            totalCount={totalCount}
            pageSize={pageSize}
            page={page}
            onPageChange={setPage}
            onViewProduct={onViewProduct}
            onSecondaryActionClick={onSecondaryActionClick}
            headCellSx={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.14em',
              textTransform: 'uppercase' as const,
              color: 'text.secondary',
              bgcolor: theme.palette.background.default,
              borderBottom: 0,
              px: 2.25,
              py: 0.75,
            }}
          />
        ) : (
          <ProductsTableSkeleton
            headCellSx={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.14em',
              textTransform: 'uppercase' as const,
              color: 'text.secondary',
              bgcolor: theme.palette.background.default,
              borderBottom: 0,
              px: 2.25,
              py: 0.75,
            }}
            shownCount={pageSize}
            totalCount={totalCount}
          />
        )}
      </Stack>
    </Box>
  )
}

