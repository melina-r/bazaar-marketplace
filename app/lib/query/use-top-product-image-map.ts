'use client'

import { useMemo } from 'react'

import { useQueries } from '@tanstack/react-query'

import { fetchAdminProductImageUrl } from '@/app/lib/products/fetch-admin-product-image-url'
import { adminQueryKeys } from '@/app/lib/query/query-keys'

export function useTopProductImageMap(productIds: string[], enabled: boolean): Map<string, string> {
  const queries = useQueries({
    queries: productIds.map((productId) => ({
      queryKey: adminQueryKeys.productThumbnail(productId),
      queryFn: ({ signal }: { signal: AbortSignal }) => fetchAdminProductImageUrl(productId, signal),
      enabled: enabled && productId.trim().length > 0,
      retry: false,
      staleTime: 5 * 60_000,
    })),
  })

  return useMemo(() => {
    const map = new Map<string, string>()
    productIds.forEach((id, index) => {
      const url = queries[index]?.data
      if (url) map.set(id, url)
    })
    return map
  }, [productIds, queries])
}
