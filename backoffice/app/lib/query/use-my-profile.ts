'use client'

import { useQuery } from '@tanstack/react-query'

import { bffJson } from '@/app/lib/api/bff-json'
import { BFF_USER_PROFILE_ME } from '@/app/lib/query/bff-paths'
import { adminQueryKeys } from '@/app/lib/query/query-keys'
import {
  parseAdminUserProfileDetailResponse,
  type AdminUserProfileRow,
} from '@/app/lib/user-profiles-gateway-response'

/** Perfil del usuario autenticado (`GET /api/user-profiles/me`) vía BFF + React Query. */
export function useMyProfile() {
  return useQuery<AdminUserProfileRow>({
    queryKey: adminQueryKeys.myProfile(),
    queryFn: async ({ signal }) => {
      const json = await bffJson(BFF_USER_PROFILE_ME, signal)
      const profile = parseAdminUserProfileDetailResponse(json)
      if (!profile) throw new Error('PROFILE_PARSE_FAILED')
      return profile
    },
  })
}
