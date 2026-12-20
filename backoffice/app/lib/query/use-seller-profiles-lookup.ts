'use client'

import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import type { SellerProfileSummary } from '@/app/lib/products/product-seller-profiles'
import {
  fetchSellerProfileLookupIndex,
  resolveSellerProfileSummary,
  resolveSellerProfilesBatch,
} from '@/app/lib/products/resolve-seller-profile'
import { adminQueryKeys } from '@/app/lib/query/query-keys'

const SELLER_PROFILE_STALE_MS = 5 * 60 * 1000

/** Vendedor vía listado admin (datos completos para la UI del detalle). */
export function useSellerProfile(sellerId: string | undefined) {
  const id = sellerId?.trim() ?? ''

  return useQuery({
    queryKey: adminQueryKeys.sellerProfileResolved(id),
    queryFn: async ({ signal }) => {
      const rows = await fetchSellerProfileLookupIndex(signal)
      return resolveSellerProfileSummary(id, signal, rows)
    },
    enabled: id.length > 0,
    staleTime: SELLER_PROFILE_STALE_MS,
  })
}

/** Tabla: un listado admin compartido para todos los `sellerId` de la página. */
export function useSellerProfilesLookup(sellerIds: string[]): Map<string, SellerProfileSummary> {
  const uniqueIds = useMemo(
    () => [...new Set(sellerIds.map((id) => id.trim()).filter((id) => id.length > 0))],
    [sellerIds],
  )

  const lookupKey = uniqueIds.slice().sort().join('\0')

  const { data } = useQuery({
    queryKey: adminQueryKeys.sellerProfilesResolved(lookupKey),
    queryFn: ({ signal }) => resolveSellerProfilesBatch(uniqueIds, signal),
    enabled: uniqueIds.length > 0,
    staleTime: SELLER_PROFILE_STALE_MS,
  })

  return data ?? new Map<string, SellerProfileSummary>()
}
