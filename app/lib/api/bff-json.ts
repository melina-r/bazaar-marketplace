'use client'

import { bffFetch } from '@/app/lib/api/fetch'

/** GET JSON al mismo origen (rutas `/api/...` de Next), con auth BFF ya aplicada en `bffFetch`. */
export async function bffJson(endpoint: string, signal: AbortSignal): Promise<unknown> {
  const res = await bffFetch(endpoint, { signal, cache: 'no-store' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
