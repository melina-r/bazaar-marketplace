'use client'

import { useQuery } from '@tanstack/react-query'

import { bffJson } from '@/app/lib/api/bff-json'

/** Carga un total agregado (envelope paginado) para las tarjetas KPI del dashboard. */
export function useAdminTotal(
  queryKey: readonly unknown[],
  endpoint: string,
  parseTotal: (json: unknown) => number,
) {
  return useQuery({
    queryKey,
    queryFn: async ({ signal }) => parseTotal(await bffJson(endpoint, signal)),
    staleTime: 60_000,
  })
}
