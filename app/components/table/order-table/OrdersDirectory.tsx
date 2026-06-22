'use client'

import { useMemo, useState, type ReactNode } from 'react'

import FilterAltOffRounded from '@mui/icons-material/FilterAltOffRounded'
import ReceiptLongRounded from '@mui/icons-material/ReceiptLongRounded'
import SearchOffRounded from '@mui/icons-material/SearchOffRounded'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import { useTheme } from '@mui/material/styles'

import { ConnectionErrorPanel } from '@/app/components/ConnectionErrorPanel'
import { EmptyState } from '@/app/components/EmptyState'
import { PageHeader } from '@/app/components/PageHeader'
import { DirectoryTableToolbar } from '@/app/components/table/DirectoryTableToolbar'
import { OrdersTable } from '@/app/components/table/order-table/OrdersTable'
import { useTranslations } from '@/app/i18n/use-translations'
import type { TranslationKey } from '@/app/i18n/messages/types'
import {
  ORDER_LIST_FILTERS,
  type OrderListFilter,
} from '@/app/lib/orders/order-status-format'
import { buildAdminOrdersListUrl } from '@/app/lib/query/admin-directory-urls'
import { effectiveDirectoryTotalForSearchMismatch } from '@/app/lib/query/directory-list-effective-total'
import { directoryPaginationPageCount } from '@/app/lib/query/directory-pagination-page-count'
import { BFF_ADMIN_ORDERS_LIST } from '@/app/lib/query/bff-paths'
import { useDirectoryDebouncedSearch } from '@/app/lib/query/use-directory-debounced-search'
import { useOrders } from '@/app/lib/query/use-admin-orders-directory'
import { useSellerProfilesLookup } from '@/app/lib/query/use-seller-profiles-lookup'

export type { OrderListFilter }

export const ORDERS_DIRECTORY_DEFAULT_ENDPOINT = BFF_ADMIN_ORDERS_LIST

const PAGE_SIZE = 10

const ORDER_FILTER_KEYS = {
  all: 'orders.table.filters.all',
  pending: 'orders.table.filters.pending',
  confirmed: 'orders.table.filters.confirmed',
  rejected: 'orders.table.filters.rejected',
  cancelled: 'orders.table.filters.cancelled',
  refund_in_progress: 'orders.table.filters.refund_in_progress',
  refund_processed: 'orders.table.filters.refund_processed',
  delivered: 'orders.table.filters.delivered',
} as const satisfies Record<OrderListFilter, TranslationKey>

export type OrdersDirectoryProps = {
  onViewDetail?: (orderId: string) => void
}

export function OrdersDirectory({ onViewDetail }: OrdersDirectoryProps = {}) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()

  const { searchInput, setSearchInput, debouncedSearch, page, setPage } = useDirectoryDebouncedSearch()
  const [statusFilter, setStatusFilter] = useState<OrderListFilter>('all')

  const { url: endpoint, hasActiveSearch, hasActiveStatusFilter } = useMemo(
    () =>
      buildAdminOrdersListUrl({
        page,
        pageSize: PAGE_SIZE,
        statusFilter,
        orderIdQuery: debouncedSearch,
      }),
    [page, statusFilter, debouncedSearch],
  )

  const directory = useOrders(endpoint)

  const pageSize = directory.serverPageSize
  const visibleRows = directory.allRows
  const rowCount = visibleRows.length

  const buyerIds = useMemo(() => visibleRows.map((o) => o.buyerId), [visibleRows])
  const buyerProfiles = useSellerProfilesLookup(buyerIds)

  const effectiveTotal = useMemo(
    () =>
      effectiveDirectoryTotalForSearchMismatch({
        hasActiveSearch: hasActiveSearch || hasActiveStatusFilter,
        serverTotal: directory.serverTotal,
        rowCount,
        page,
        pageSize,
      }),
    [hasActiveSearch, hasActiveStatusFilter, directory.serverTotal, rowCount, page, pageSize],
  )

  const pageCount = directoryPaginationPageCount({
    serverTotalRows: effectiveTotal,
    pageSize,
    currentPage: page,
    rowCountOnPage: rowCount,
  })
  const viewPage = Math.min(Math.max(1, page), Math.max(1, pageCount))

  const bodyLoading = !directory.loaded || directory.fetching

  const statusOptions = useMemo(
    () =>
      ORDER_LIST_FILTERS.map((value) => ({
        value,
        label: t(ORDER_FILTER_KEYS[value]),
      })),
    [t],
  )

  const clearFilters = () => {
    setSearchInput('')
    setStatusFilter('all')
    setPage(1)
  }

  const pageHeader = (
    <PageHeader
      eyebrow={t('orders.directory.eyebrow')}
      title={t('orders.directory.title')}
      subtitle={t('orders.directory.subtitle')}
    />
  )

  const toolbar = !directory.error ? (
    <DirectoryTableToolbar
      loaded={directory.loaded}
      fetching={directory.fetching}
      onRefresh={directory.refresh}
      refreshLabel={t('orders.table.refresh')}
      nc={nc}
      search={{
        value: searchInput,
        onChange: setSearchInput,
        placeholder: t('orders.table.search.placeholder'),
        ariaLabel: t('orders.table.search.aria'),
        clearAria: t('orders.table.search.clear'),
      }}
      select={{
        value: statusFilter,
        onChange: (value) => {
          setStatusFilter(value as OrderListFilter)
          setPage(1)
        },
        label: t('common.directoryToolbar.status'),
        ariaLabel: t('orders.table.filters.aria'),
        options: statusOptions,
      }}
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
    body = hasActiveSearch ? (
      <EmptyState
        icon={<SearchOffRounded />}
        title={t('orders.directory.emptySearch')}
        description={t('common.emptyState.filteredDescription')}
        action={
          <Button variant="outlined" color="primary" onClick={() => setSearchInput('')}>
            {t('common.emptyState.clearSearch')}
          </Button>
        }
      />
    ) : hasActiveStatusFilter ? (
      <EmptyState
        icon={<FilterAltOffRounded />}
        title={t('orders.directory.emptyFilter')}
        description={t('common.emptyState.filteredDescription')}
        action={
          <Button variant="outlined" color="primary" onClick={clearFilters}>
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
