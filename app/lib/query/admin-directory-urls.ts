import { orderListFilterToApiParam, type OrderListFilter } from '@/app/lib/orders/order-status-format'
import { BFF_ADMIN_ORDERS_LIST, BFF_ADMIN_PRODUCTS_LIST } from '@/app/lib/query/bff-paths'

export function buildAdminProductsListUrl(params: {
  page: number
  pageSize: number
  titleQuery?: string
}): { url: string; hasActiveSearch: boolean } {
  const qs = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
  })
  const query = params.titleQuery?.trim() ?? ''
  const hasActiveSearch = query.length > 0
  if (hasActiveSearch) qs.set('query', query)
  return { url: `${BFF_ADMIN_PRODUCTS_LIST}?${qs.toString()}`, hasActiveSearch }
}

export function buildAdminOrdersListUrl(params: {
  page: number
  pageSize: number
  statusFilter: OrderListFilter
  orderIdQuery?: string
}): { url: string; hasActiveSearch: boolean; hasActiveStatusFilter: boolean } {
  const qs = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
  })
  const status = orderListFilterToApiParam(params.statusFilter)
  const hasActiveStatusFilter = status !== undefined
  if (status) qs.set('status', status)

  const orderId = params.orderIdQuery?.trim() ?? ''
  const hasActiveSearch = orderId.length > 0
  if (hasActiveSearch) qs.set('orderId', orderId)

  return {
    url: `${BFF_ADMIN_ORDERS_LIST}?${qs.toString()}`,
    hasActiveSearch,
    hasActiveStatusFilter,
  }
}
