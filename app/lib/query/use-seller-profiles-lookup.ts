'use client'

import { useQueries } from '@tanstack/react-query'
import { useMemo } from 'react'

import { bffJson } from '@/app/lib/api/bff-json'
import {
  type SellerProfileSummary,
  sellerProfileSummaryFromRow,
} from '@/app/lib/products/product-seller-profiles'
import { bffAdminUserProfileDetailPath } from '@/app/lib/query/bff-paths'
import { adminQueryKeys } from '@/app/lib/query/query-keys'
import { parseAdminUserProfileDetailResponse } from '@/app/lib/user-profiles-gateway-response'

const SELLER_PROFILE_STALE_MS = 5 * 60 * 1000

export function useSellerProfilesLookup(sellerIds: string[]): Map<string, SellerProfileSummary> {
  const uniqueIds = useMemo(
    () => [...new Set(sellerIds.map((id) => id.trim()).filter((id) => id.length > 0))],
    [sellerIds],
  )

  const queries = useQueries({
    queries: uniqueIds.map((sellerId) => ({
      queryKey: adminQueryKeys.userProfileDetail(sellerId),
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        const profile = parseAdminUserProfileDetailResponse(
          await bffJson(bffAdminUserProfileDetailPath(sellerId), signal),
        )
        if (!profile) return null
        return { sellerId, summary: sellerProfileSummaryFromRow(profile) }
      },
      enabled: sellerId.length > 0,
      staleTime: SELLER_PROFILE_STALE_MS,
    })),
  })

  return useMemo(() => {
    const map = new Map<string, SellerProfileSummary>()
    for (const query of queries) {
      if (!query.data) continue
      map.set(query.data.sellerId, query.data.summary)
    }
    return map
  }, [queries])
}
