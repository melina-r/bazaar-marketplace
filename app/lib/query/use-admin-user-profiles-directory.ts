'use client'

import {
  type AdminDirectoryListState,
  useAdminBffDirectoryListQuery,
} from '@/app/lib/query/admin-bff-directory-list-query'
import { adminQueryKeys } from '@/app/lib/query/query-keys'
import {
  parseAdminUserProfilesGatewayResponse,
  type AdminUserProfileRow,
} from '@/app/lib/user-profiles-gateway-response'

export type AdminUserProfilesDirectoryState = AdminDirectoryListState<AdminUserProfileRow>

export type UseUserProfilesOptions = {
  onSuccessfulLoad?: () => void
  enabled?: boolean
}

/** Listado admin de perfiles de usuario (BFF + React Query). */
export function useUserProfiles(
  endpoint: string,
  options?: UseUserProfilesOptions,
): AdminUserProfilesDirectoryState {
  const enabled = options?.enabled !== false && endpoint.length > 0

  return useAdminBffDirectoryListQuery({
    queryKey: adminQueryKeys.userProfiles(endpoint),
    endpoint,
    enabled,
    parse: parseAdminUserProfilesGatewayResponse,
    defaultPageSize: 4,
    onSuccessfulLoad: options?.onSuccessfulLoad,
  })
}

