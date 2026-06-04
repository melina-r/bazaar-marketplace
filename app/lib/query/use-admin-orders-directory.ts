'use client'

import {
  type AdminDirectoryListState,
  useAdminBffDirectoryListQuery,
} from '@/app/lib/query/admin-bff-directory-list-query'
import { adminQueryKeys } from '@/app/lib/query/query-keys'
import { parseOrdersGatewayResponse, type AdminOrderRow } from '@/app/lib/orders-gateway-response'

export type AdminOrdersDirectoryState = AdminDirectoryListState<AdminOrderRow>

export type UseOrdersOptions = {
  onSuccessfulLoad?: () => void
  enabled?: boolean
}

/** Listado de órdenes del backoffice (BFF + React Query). */
export function useOrders(
  endpoint: string,
  options?: UseOrdersOptions,
): AdminOrdersDirectoryState {
  const enabled = options?.enabled !== false && endpoint.length > 0

  return useAdminBffDirectoryListQuery({
    queryKey: adminQueryKeys.orders(endpoint),
    endpoint,
    enabled,
    parse: parseOrdersGatewayResponse,
    defaultPageSize: 10,
    onSuccessfulLoad: options?.onSuccessfulLoad,
  })
}
