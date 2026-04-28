'use client'

import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import {
  parseUsersGatewayResponse,
  type AdminUserRow,
} from '@/app/lib/users-gateway-response'

export type AdminUsersDirectoryState = {
  loaded: boolean
  error: string | null
  allRows: AdminUserRow[]
  serverTotal: number
  serverPageSize: number
  fetching: boolean
  /** Vuelve a pedir el listado (mismo endpoint). */
  refresh: () => void
}

export type UseUsersTableDataOptions = {
  /** Se llama solo cuando el JSON se parseó bien (p. ej. volver a la página 1). */
  onSuccessfulLoad?: () => void
}

/**
 * Fetch del listado de usuarios + parseo tolerante del JSON del gateway.
 */
export function useUsersTableData(
  endpoint: string,
  options?: UseUsersTableDataOptions,
): AdminUsersDirectoryState {
  const onSuccessfulLoadRef = useRef(options?.onSuccessfulLoad)
  useLayoutEffect(() => {
    onSuccessfulLoadRef.current = options?.onSuccessfulLoad
  }, [options?.onSuccessfulLoad])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [allRows, setAllRows] = useState<AdminUserRow[]>([])
  const [serverTotal, setServerTotal] = useState(0)
  const [serverPageSize, setServerPageSize] = useState(4)
  const [fetching, setFetching] = useState(false)
  const [refreshTick, setRefreshTick] = useState(0)

  const refresh = useCallback(() => {
    setRefreshTick((t) => t + 1)
  }, [])

  useEffect(() => {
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
        const parsed = parseUsersGatewayResponse(json)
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
  }, [endpoint, refreshTick])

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
