import { parseAdminProductResponseJson } from '@/app/lib/admin-product-detail-gateway'
import { bffFetch } from '@/app/lib/api/fetch'
import { bffAdminProductDetailPath } from '@/app/lib/query/bff-paths'

export async function fetchAdminProductImageUrl(productId: string, signal?: AbortSignal): Promise<string | undefined> {
  const id = productId.trim()
  if (!id) return undefined

  try {
    const res = await bffFetch(bffAdminProductDetailPath(id), { cache: 'no-store', signal })
    if (!res.ok) return undefined
    const draft = parseAdminProductResponseJson(await res.json())
    const src = draft?.media.images[0]?.src?.trim()
    return src && src.length > 0 ? src : undefined
  } catch {
    return undefined
  }
}
