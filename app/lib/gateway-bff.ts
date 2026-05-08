import type { NextRequest } from 'next/server'

/** Path en el gateway upstream para validar el token tras el login Firebase. */
export const GATEWAY_ADMIN_AUTHENTICATE_PATH = '/api/admin/authenticate' as const

/**
 * Proxy hacia el gateway upstream. Si `BAZAAR_GATEWAY_BASE_URL` no está definido, devuelve `null`
 * y el Route Handler puede servir fixtures locales.
 *
 * `upstreamPath` debe ser el path del recurso en el gateway (ej. `/api/admin/users`),
 * sin el prefijo `/api/gateway` de Next.
 */
export async function proxyGateway(
  upstreamPath: string,
  incoming: NextRequest,
  init: { method: string; body?: string; contentType?: string } = { method: 'GET' },
): Promise<Response | null> {
  const raw = process.env.BAZAAR_GATEWAY_BASE_URL?.trim()
  if (!raw) return null

  const normalizedBase = raw.replace(/\/$/, '')
  const path = upstreamPath.startsWith('/') ? upstreamPath : `/${upstreamPath}`
  const search = incoming.nextUrl.search
  const url = `${normalizedBase}${path}${search}`

  const headers = new Headers()
  const auth = incoming.headers.get('authorization')
  if (auth) headers.set('authorization', auth)
  const cookie = incoming.headers.get('cookie')
  if (cookie) headers.set('cookie', cookie)

  if (init.contentType) headers.set('content-type', init.contentType)

  return fetch(url, { method: init.method, headers, body: init.body, cache: 'no-store' })
}

export async function proxyGatewayGet(upstreamPath: string, incoming: NextRequest): Promise<Response | null> {
  return proxyGateway(upstreamPath, incoming, { method: 'GET' })
}
