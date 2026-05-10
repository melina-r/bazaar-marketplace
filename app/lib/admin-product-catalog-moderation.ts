import { bffFetch } from '@/app/lib/api/fetch'
import { draftToAdminUpdateProductRequest, parseAdminProductResponseJson } from '@/app/lib/admin-product-detail-gateway'
import { bffAdminProductDetailPath } from '@/app/lib/query/bff-paths'

/** Lee el producto admin y envía `PUT` con el mismo cuerpo que el detalle, cambiando solo `adminStatus`. */
export async function putAdminProductCatalogAdminStatus(
  productId: string,
  adminStatus: 'allowed' | 'blocked',
): Promise<void> {
  const path = bffAdminProductDetailPath(productId)
  const resGet = await bffFetch(path, { cache: 'no-store' })
  if (!resGet.ok) {
    throw new Error(`No se pudo cargar el producto (${resGet.status}).`)
  }
  const json: unknown = await resGet.json()
  const draft = parseAdminProductResponseJson(json)
  if (!draft) {
    throw new Error('El servidor devolvió un producto en un formato no reconocido.')
  }
  const body = { ...draftToAdminUpdateProductRequest(draft), adminStatus }
  const resPut = await bffFetch(path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!resPut.ok) {
    const text = await resPut.text().catch(() => '')
    throw new Error(text || `No se pudo actualizar el producto (${resPut.status}).`)
  }
}
