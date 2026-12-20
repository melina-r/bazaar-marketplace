'use client'

/**
 * Cliente HTTP del backoffice hacia **el mismo origen** (rutas `/api/...` de Next).
 *
 * - Añade `Authorization: Bearer …` cuando hay sesión Firebase (`getFirebaseIdTokenForBff`).
 * - En 401/403 dispara el handler registrado por `AuthProvider` (cerrar sesión / mensaje).
 *
 * Para respuestas JSON del BFF preferí `bffJson` desde los hooks en lugar de repetir `res.ok` + `json()`.
 */

import { getFirebaseIdTokenForBff } from '@/app/lib/firebase/id-token-for-bff'

export type UnauthorizedReason = 'unauthenticated' | 'forbidden'
type UnauthorizedHandler = (reason: UnauthorizedReason) => void
type TokenProvider = () => Promise<string | null>

export type BffFetchOptions = {
  /** Evita cerrar sesión global en 401/403 (p. ej. `GET /api/admin/authenticate` durante el login). */
  skipUnauthorizedHandler?: boolean
}

let unauthorizedHandler: UnauthorizedHandler | null = null

const defaultTokenProvider: TokenProvider = () => getFirebaseIdTokenForBff()

let tokenProvider: TokenProvider = defaultTokenProvider

export function setUnauthorizedHandler(next: UnauthorizedHandler | null): void {
  unauthorizedHandler = next
}

/** Tests o entornos sin Firebase pueden inyectar otro proveedor de token. */
export function setTokenProvider(next: TokenProvider | null): void {
  tokenProvider = next ?? defaultTokenProvider
}

export async function bffFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
  options?: BffFetchOptions,
): Promise<Response> {
  const headers = new Headers(init.headers)
  const token = await tokenProvider()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(input, { ...init, headers })

  if (!options?.skipUnauthorizedHandler) {
    if (res.status === 401) unauthorizedHandler?.('unauthenticated')
    else if (res.status === 403) unauthorizedHandler?.('forbidden')
  }

  return res
}
