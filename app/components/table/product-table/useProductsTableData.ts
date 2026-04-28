'use client'

import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import { parseProductsGatewayResponse } from '@/app/lib/products-gateway-response'

export type AdminProductsDirectoryState = {
  loaded: boolean
  error: string | null
  allRows: AdminProductRow[]
  serverTotal: number
  serverPageSize: number
  fetching: boolean
  refresh: () => void
}

export type UseProductsTableDataOptions = {
  onSuccessfulLoad?: () => void
  /** Si es false, no hace fetch (para montar el hook desde componentes que también tienen modo estático). */
  enabled?: boolean
}

export function useProductsTableData(
  endpoint: string,
  options?: UseProductsTableDataOptions,
): AdminProductsDirectoryState {
  const enabled = options?.enabled !== false
  const onSuccessfulLoadRef = useRef(options?.onSuccessfulLoad)
  useLayoutEffect(() => {
    onSuccessfulLoadRef.current = options?.onSuccessfulLoad
  }, [options?.onSuccessfulLoad])

  const [loaded, setLoaded] = useState(() => !enabled)
  const [error, setError] = useState<string | null>(null)
  const [allRows, setAllRows] = useState<AdminProductRow[]>([])
  const [serverTotal, setServerTotal] = useState(0)
  const [serverPageSize, setServerPageSize] = useState(3)
  const [fetching, setFetching] = useState(false)
  const [refreshTick, setRefreshTick] = useState(0)

  const refresh = useCallback(() => {
    setRefreshTick((t) => t + 1)
  }, [])

  useEffect(() => {
    if (!enabled) return

    let cancelled = false
    const controller = new AbortController()

    startTransition(() => {
      setFetching(true)
      setError(null)
    })

    fetch(endpoint, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<unknown>
      })
      .then((json) => {
        /* v8 ignore start — carrera: unmount / abort antes del JSON */
        if (cancelled) return
        /* v8 ignore end */
        const parsed = parseProductsGatewayResponse(json)
        setAllRows(parsed.rows)
        setServerTotal(parsed.total)
        setServerPageSize(parsed.pageSize)
        setLoaded(true)
        onSuccessfulLoadRef.current?.()
      })
      .catch((e: unknown) => {
        /* v8 ignore start — carrera: abort o desmontaje */
        if (cancelled || (e instanceof DOMException && e.name === 'AbortError')) return
        /* v8 ignore end */
        setError(e instanceof Error ? e.message : 'Error desconocido')
      })
      .finally(() => {
        if (!cancelled) setFetching(false)
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [enabled, endpoint, refreshTick])

  return {
    loaded,
    error,
    allRows,
    serverTotal,
    serverPageSize,
    fetching,
    refresh,
  }
}
