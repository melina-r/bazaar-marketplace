'use client'

import { useMemo, useState, type ReactNode } from 'react'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

import { ConnectionErrorPanel } from '@/app/components/ConnectionErrorPanel'
import { OrdersTable } from '@/app/components/table/order-table/OrdersTable'
import { type OrderListFilter, OrdersTableToolbar } from '@/app/components/table/order-table/ui/OrdersTableToolbar'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'
import { effectiveDirectoryTotalForSearchMismatch } from '@/app/lib/query/directory-list-effective-total'
import { directoryPaginationPageCount } from '@/app/lib/query/directory-pagination-page-count'
import { BFF_ADMIN_ORDERS_LIST } from '@/app/lib/query/bff-paths'
import { useOrders } from '@/app/lib/query/use-admin-orders-directory'
import { useSellerProfilesLookup } from '@/app/lib/query/use-seller-profiles-lookup'

export const ORDERS_DIRECTORY_DEFAULT_ENDPOINT = BFF_ADMIN_ORDERS_LIST

const PAGE_SIZE = 10

const eyebrowSx = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.2em',
  color: 'primary.main',
}

// El gateway todavía no soporta filtrar órdenes por estado: no enviamos `status` en el
// request y aplicamos el filtro del lado del cliente sobre la página cargada.
function buildOrdersUrl(page: number, pageSize: number): string {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
  return `${BFF_ADMIN_ORDERS_LIST}?${qs.toString()}`
}

export type OrdersDirectoryProps = {
  /** Navegación al detalle de una orden. La inyecta el page client (mantiene este componente testeable en Storybook). */
  onViewDetail?: (orderId: string) => void
}

/**
 * Directorio de órdenes: header + toolbar (filtros de estado + actualizar) + tabla paginada.
 */
export function OrdersDirectory({ onViewDetail }: OrdersDirectoryProps = {}) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()

  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState<OrderListFilter>('all')

  const endpoint = useMemo(() => buildOrdersUrl(page, PAGE_SIZE), [page])

  const directory = useOrders(endpoint)

  const pageSize = directory.serverPageSize

  // Filtro por estado resuelto en el cliente (el backend aún no lo soporta).
  const visibleRows = useMemo(() => {
    if (filter === 'all') return directory.allRows
    return directory.allRows.filter((o) => o.status.trim().toLowerCase() === filter)
  }, [directory.allRows, filter])

  const rowCount = visibleRows.length

  const buyerIds = useMemo(() => visibleRows.map((o) => o.buyerId), [visibleRows])
  const buyerProfiles = useSellerProfilesLookup(buyerIds)

  const effectiveTotal = useMemo(
    () =>
      effectiveDirectoryTotalForSearchMismatch({
        hasActiveSearch: filter !== 'all',
        serverTotal: directory.serverTotal,
        rowCount,
        page,
        pageSize,
      }),
    [filter, directory.serverTotal, rowCount, page, pageSize],
  )

  const pageCount = directoryPaginationPageCount({
    serverTotalRows: effectiveTotal,
    pageSize,
    currentPage: page,
    rowCountOnPage: rowCount,
  })
  const viewPage = Math.min(Math.max(1, page), Math.max(1, pageCount))

  const bodyLoading = !directory.loaded || directory.fetching

  const alertSx = {
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    alignItems: 'center',
    '& .MuiAlert-message': { width: '100%' },
  }

  const pageHeader = (
    <Stack spacing={1}>
      <Typography component="span" sx={eyebrowSx}>
        {t('orders.directory.eyebrow')}
      </Typography>
      <Typography component="h2" variant="h4" sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.03em' }}>
        {t('orders.directory.title')}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 560 }}>
        {t('orders.directory.subtitle')}
      </Typography>
    </Stack>
  )

  const toolbar = !directory.error ? (
    <OrdersTableToolbar
      loaded={directory.loaded}
      fetching={directory.fetching}
      filter={filter}
      onFilter={(next) => {
        setFilter(next)
        setPage(1)
      }}
      onRefresh={directory.refresh}
      nc={nc}
    />
  ) : null

  let body: ReactNode

  if (directory.error) {
    body = (
      <ConnectionErrorPanel
        technicalDetail={directory.error ?? t('orders.directory.unknownError')}
        onRetry={directory.refresh}
        description={t('orders.directory.listErrorDescription')}
      />
    )
  } else if (directory.loaded && !directory.fetching && rowCount === 0) {
    body = (
      <Alert severity="info" role="status" sx={alertSx} variant="outlined">
        {filter !== 'all' ? t('orders.directory.emptyFilter') : t('orders.directory.empty')}
      </Alert>
    )
  } else {
    body = (
      <OrdersTable
        rows={visibleRows}
        pageSize={pageSize}
        pageCount={pageCount}
        viewPage={viewPage}
        denominator={effectiveTotal}
        onPageChange={(next) => setPage(next)}
        buyerProfiles={buyerProfiles}
        onViewDetail={onViewDetail}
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
