import type { NextRequest } from 'next/server'
import { headers } from 'next/headers'

import type { ProductDetailDraft } from '@/app/components/product-detail'
import { adminProductDetailFixture } from '@/app/lib/fixtures/admin-product-detail'

function baseUrlFromEnv(): string | null {
  const raw = process.env.BAZAAR_GATEWAY_BASE_URL?.trim()
  if (!raw) return null
  return raw.replace(/\/$/, '')
}

async function proxyAdminProductDetailWithHeaders(id: string, incoming: Headers): Promise<Response | null> {
  const baseUrl = baseUrlFromEnv()
  if (!baseUrl) return null

  const url = `${baseUrl}/admin/products/${encodeURIComponent(id)}`

  const outgoing = new Headers()
  const auth = incoming.get('authorization')
  if (auth) outgoing.set('authorization', auth)
  const cookie = incoming.get('cookie')
  if (cookie) outgoing.set('cookie', cookie)

  return fetch(url, { method: 'GET', headers: outgoing, cache: 'no-store' })
}

/** Para Route Handlers: conserva el request original para forwardear headers. */
export async function proxyAdminProductDetail(id: string, req: NextRequest): Promise<Response | null> {
  return proxyAdminProductDetailWithHeaders(id, req.headers)
}

/** Para Server Components: devuelve el draft (fixture o gateway real). */
export async function getAdminProductDetailDraft(id: string): Promise<ProductDetailDraft> {
  const h = await headers()
  const upstream = await proxyAdminProductDetailWithHeaders(id, h)
  if (!upstream) return adminProductDetailFixture(id)

  if (!upstream.ok) {
    throw new Error(`Gateway: no se pudo cargar producto ${id}. Status ${upstream.status}`)
  }

  return (await upstream.json()) as ProductDetailDraft
}

