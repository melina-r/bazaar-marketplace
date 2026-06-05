'use client'

import { useMemo, useState, type ReactNode } from 'react'

import FilterAltOffRounded from '@mui/icons-material/FilterAltOffRounded'
import ReceiptLongRounded from '@mui/icons-material/ReceiptLongRounded'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import { useTheme } from '@mui/material/styles'

import { ConnectionErrorPanel } from '@/app/components/ConnectionErrorPanel'
import { EmptyState } from '@/app/components/EmptyState'
import { PageHeader } from '@/app/components/PageHeader'
import { OrdersTable } from '@/app/components/table/order-table/OrdersTable'
import { type OrderListFilter, OrdersTableToolbar } from '@/app/components/table/order-table/ui/OrdersTableToolbar'
import { useTranslations } from '@/app/i18n/use-translations'
import { effectiveDirectoryTotalForSearchMismatch } from '@/app/lib/query/directory-list-effective-total'
import { directoryPaginationPageCount } from '@/app/lib/query/directory-pagination-page-count'
import { BFF_ADMIN_ORDERS_LIST } from '@/app/lib/query/bff-paths'
import { useOrders } from '@/app/lib/query/use-admin-orders-directory'
import { useSellerProfilesLookup } from '@/app/lib/query/use-seller-profiles-lookup'

export const ORDERS_DIRECTORY_DEFAULT_ENDPOINT = BFF_ADMIN_ORDERS_LIST

const PAGE_SIZE = 10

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

  const pageHeader = (
    <PageHeader
      eyebrow={t('orders.directory.eyebrow')}
      title={t('orders.directory.title')}
      subtitle={t('orders.directory.subtitle')}
    />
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
    body =
      filter !== 'all' ? (
        <EmptyState
          icon={<FilterAltOffRounded />}
          title={t('orders.directory.emptyFilter')}
          description={t('common.emptyState.filteredDescription')}
          action={
            <Button
              variant="outlined"
              color="primary"
              onClick={() => {
                setFilter('all')
                setPage(1)
              }}
            >
              {t('common.emptyState.clearFilters')}
            </Button>
          }
        />
      ) : (
        <EmptyState
          icon={<ReceiptLongRounded />}
          title={t('orders.directory.empty')}
          description={t('common.emptyState.defaultDescription')}
        />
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
