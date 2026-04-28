'use client'

/**
 * Wrapper de `fetch` para llamadas al gateway: adjunta el bearer token de
 * Firebase y notifica al `AuthProvider` cuando la respuesta es 401/403 para
 * que expulse la sesión.
 */

import { getFirebaseAuth } from '@/app/lib/firebase/client'

export type UnauthorizedReason = 'unauthenticated' | 'forbidden'
type UnauthorizedHandler = (reason: UnauthorizedReason) => void
type TokenProvider = () => Promise<string | null>

let handler: UnauthorizedHandler | null = null

const defaultTokenProvider: TokenProvider = async () => {
  const user = getFirebaseAuth().currentUser
  return user ? await user.getIdToken() : null
}

let tokenProvider: TokenProvider = defaultTokenProvider

export function setUnauthorizedHandler(next: UnauthorizedHandler | null): void {
  handler = next
}

export function setTokenProvider(next: TokenProvider | null): void {
  tokenProvider = next ?? defaultTokenProvider
}

export async function apiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers)
  const token = await tokenProvider()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(input, { ...init, headers })

  if (res.status === 401) handler?.('unauthenticated')
  else if (res.status === 403) handler?.('forbidden')

  return res
}
