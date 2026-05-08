'use client'

import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import {
  type AdminDirectoryListState,
  useAdminBffDirectoryListQuery,
} from '@/app/lib/query/admin-bff-directory-list-query'
import { adminQueryKeys } from '@/app/lib/query/query-keys'
import { parseProductsGatewayResponse } from '@/app/lib/products-gateway-response'

export type AdminProductsDirectoryState = AdminDirectoryListState<AdminProductRow>

export type UseProductsOptions = {
  onSuccessfulLoad?: () => void
  enabled?: boolean
}

/** Listado de productos del backoffice (BFF + React Query). */
export function useProducts(
  endpoint: string,
  options?: UseProductsOptions,
): AdminProductsDirectoryState {
  const enabled = options?.enabled !== false && endpoint.length > 0

  return useAdminBffDirectoryListQuery({
    queryKey: adminQueryKeys.products(endpoint),
    endpoint,
    enabled,
    parse: parseProductsGatewayResponse,
    defaultPageSize: 3,
    onSuccessfulLoad: options?.onSuccessfulLoad,
  })
}
