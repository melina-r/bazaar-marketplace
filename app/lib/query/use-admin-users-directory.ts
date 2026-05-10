'use client'

import {
  type AdminDirectoryListState,
  useAdminBffDirectoryListQuery,
} from '@/app/lib/query/admin-bff-directory-list-query'
import { adminQueryKeys } from '@/app/lib/query/query-keys'
import {
  parseUsersGatewayResponse,
  type AdminUserRow,
} from '@/app/lib/users-gateway-response'

export type AdminUsersDirectoryState = AdminDirectoryListState<AdminUserRow>

export type UseUsersOptions = {
  onSuccessfulLoad?: () => void
}

/** Listado de usuarios del backoffice (BFF + React Query). */
export function useUsers(
  endpoint: string,
  options?: UseUsersOptions,
): AdminUsersDirectoryState {
  const enabled = endpoint.length > 0

  return useAdminBffDirectoryListQuery({
    queryKey: adminQueryKeys.users(endpoint),
    endpoint,
    enabled,
    parse: parseUsersGatewayResponse,
    defaultPageSize: 5,
    onSuccessfulLoad: options?.onSuccessfulLoad,
  })
}
