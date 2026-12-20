'use client'

import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { useEffect, useLayoutEffect, useRef } from 'react'

import { bffJson } from '@/app/lib/api/bff-json'
import type { BffPaginatedList } from '@/app/lib/gateway/bff-paginated-list'

export type AdminDirectoryListState<TRow> = {
  loaded: boolean
  error: string | null
  allRows: TRow[]
  serverTotal: number
  serverPageSize: number
  fetching: boolean
  refresh: () => void
}

function useRunWhenQueryHasNewSuccessData(
  enabled: boolean,
  query: Pick<UseQueryResult, 'isSuccess' | 'data' | 'dataUpdatedAt'>,
  onSuccessfulLoad: (() => void) | undefined,
): void {
  const onSuccessfulLoadRef = useRef(onSuccessfulLoad)
  useLayoutEffect(() => {
    onSuccessfulLoadRef.current = onSuccessfulLoad
  }, [onSuccessfulLoad])

  const lastHandledDataUpdatedAt = useRef(0)

  useEffect(() => {
    if (!enabled || !query.isSuccess || query.data === undefined) return
    if (query.dataUpdatedAt === lastHandledDataUpdatedAt.current) return
    lastHandledDataUpdatedAt.current = query.dataUpdatedAt
    onSuccessfulLoadRef.current?.()
  }, [enabled, query.isSuccess, query.data, query.dataUpdatedAt])
}

function mapListQueryToDirectoryState<TRow>(
  query: UseQueryResult<BffPaginatedList<TRow>>,
  enabled: boolean,
  defaultPageSize: number,
): AdminDirectoryListState<TRow> {
  const parsed = query.data
  const errorMessage =
    enabled && query.isError
      ? query.error instanceof Error
        ? query.error.message
        : 'Error desconocido'
      : null

  return {
    loaded: !enabled || query.isSuccess,
    error: errorMessage,
    allRows: parsed?.rows ?? [],
    serverTotal: parsed?.total ?? 0,
    serverPageSize: parsed?.pageSize ?? defaultPageSize,
    fetching: enabled && query.isFetching,
    refresh: () => {
      void query.refetch()
    },
  }
}

export type AdminBffDirectoryListQueryConfig<TRow> = {
  queryKey: readonly unknown[]
  endpoint: string
  enabled: boolean
  parse: (json: unknown) => BffPaginatedList<TRow>
  defaultPageSize: number
  onSuccessfulLoad?: () => void
}

/**
 * Una query de listado admin (usuarios / productos / …): JSON vía `bffJson`, parseo de dominio,
 * estado de tabla y callback opcional tras cada carga exitosa.
 */
export function useAdminBffDirectoryListQuery<TRow>(
  config: AdminBffDirectoryListQueryConfig<TRow>,
): AdminDirectoryListState<TRow> {
  const query = useQuery({
    queryKey: config.queryKey,
    queryFn: async ({ signal }) => config.parse(await bffJson(config.endpoint, signal)),
    enabled: config.enabled,
  })

  useRunWhenQueryHasNewSuccessData(config.enabled, query, config.onSuccessfulLoad)

  return mapListQueryToDirectoryState(query, config.enabled, config.defaultPageSize)
}
