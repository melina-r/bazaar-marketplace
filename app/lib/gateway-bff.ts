import type { NextRequest } from 'next/server'

/** Path en el gateway upstream para validar el token tras el login Firebase. */
export const GATEWAY_ADMIN_AUTHENTICATE_PATH = '/api/admin/authenticate' as const

type ProxyInit = { method: string; body?: BodyInit; contentType?: string }

/**
 * Proxy hacia el gateway upstream. Si `BAZAAR_GATEWAY_BASE_URL` no está definido, devuelve `null`
 * y el Route Handler puede servir fixtures locales.
 *
 * `upstreamPath` debe ser el path del recurso en el gateway (ej. `/api/admin/users`),
 * sin el prefijo `/api/gateway` de Next.
 */
export async function proxyGatewayWithHeaders(
  upstreamPath: string,
  requestHeaders: Headers,
  search: string,
  init: ProxyInit = { method: 'GET' },
): Promise<Response | null> {
  const raw = process.env.BAZAAR_GATEWAY_BASE_URL?.trim()
  if (!raw) return null

  const normalizedBase = raw.replace(/\/$/, '')
  const path = upstreamPath.startsWith('/') ? upstreamPath : `/${upstreamPath}`
  const url = `${normalizedBase}${path}${search}`

  const headers = new Headers()
  const auth = requestHeaders.get('authorization')
  if (auth) headers.set('authorization', auth)
  const cookie = requestHeaders.get('cookie')
  if (cookie) headers.set('cookie', cookie)

  if (init.contentType) headers.set('content-type', init.contentType)

  return fetch(url, { method: init.method, headers, body: init.body, cache: 'no-store' })
}

export async function proxyGatewayGetWithHeaders(
  upstreamPath: string,
  requestHeaders: Headers,
  search = '',
): Promise<Response | null> {
  return proxyGatewayWithHeaders(upstreamPath, requestHeaders, search, { method: 'GET' })
}

export async function proxyGateway(
  upstreamPath: string,
  incoming: NextRequest,
  init: ProxyInit = { method: 'GET' },
): Promise<Response | null> {
  return proxyGatewayWithHeaders(upstreamPath, incoming.headers, incoming.nextUrl.search, init)
}

export async function proxyGatewayGet(upstreamPath: string, incoming: NextRequest): Promise<Response | null> {
  return proxyGatewayWithHeaders(upstreamPath, incoming.headers, incoming.nextUrl.search, { method: 'GET' })
}
