import { bffJson } from '@/app/lib/api/bff-json'
import {
  type SellerProfileSummary,
  sellerProfileSummaryFromRow,
} from '@/app/lib/products/product-seller-profiles'
import { BFF_ADMIN_USER_PROFILES_LIST, bffAdminUserProfileDetailPath } from '@/app/lib/query/bff-paths'
import {
  type AdminUserProfileRow,
  parseAdminUserProfileDetailResponse,
  parseAdminUserProfilesGatewayResponse,
} from '@/app/lib/user-profiles-gateway-response'

/** Listado admin paginado — fuente con email, DNI, ubicación, etc. (hasta que exista GET admin por id). */
const LOOKUP_PAGE_SIZE = 50
const MAX_LOOKUP_PAGES = 10

export function findSellerProfileRow(
  rows: readonly AdminUserProfileRow[],
  sellerId: string,
): AdminUserProfileRow | undefined {
  const key = sellerId.trim()
  if (!key) return undefined
  const byUserId = rows.find((r) => r.userId?.trim() === key)
  if (byUserId) return byUserId
  return rows.find((r) => String(r.id) === key)
}

export async function fetchSellerProfileLookupIndex(signal: AbortSignal): Promise<AdminUserProfileRow[]> {
  const rows: AdminUserProfileRow[] = []
  let page = 1

  for (let i = 0; i < MAX_LOOKUP_PAGES; i++) {
    const qs = new URLSearchParams({ page: String(page), pageSize: String(LOOKUP_PAGE_SIZE) })
    const json = await bffJson(`${BFF_ADMIN_USER_PROFILES_LIST}?${qs.toString()}`, signal)
    const batch = parseAdminUserProfilesGatewayResponse(json)
    rows.push(...batch.rows)

    const loaded = page * batch.pageSize
    if (batch.rows.length === 0 || loaded >= batch.total) break
    page += 1
  }

  return rows
}

async function fetchSellerProfileDetail(sellerId: string, signal: AbortSignal): Promise<AdminUserProfileRow | null> {
  try {
    const json = await bffJson(bffAdminUserProfileDetailPath(sellerId), signal)
    return parseAdminUserProfileDetailResponse(json)
  } catch {
    return null
  }
}

/**
 * Resuelve vendedor desde el listado admin (datos completos).
 * Fallback a GET por id solo si no aparece en el listado.
 */
export async function resolveSellerProfileSummary(
  sellerId: string,
  signal: AbortSignal,
  prefetchedRows?: readonly AdminUserProfileRow[],
): Promise<SellerProfileSummary | null> {
  const key = sellerId.trim()
  if (!key) return null

  const rows = prefetchedRows ?? (await fetchSellerProfileLookupIndex(signal))
  const fromList = findSellerProfileRow(rows, key)
  if (fromList) return sellerProfileSummaryFromRow(fromList)

  const fromDetail = await fetchSellerProfileDetail(key, signal)
  if (fromDetail) return sellerProfileSummaryFromRow(fromDetail)

  return null
}

export async function resolveSellerProfilesBatch(
  sellerIds: string[],
  signal: AbortSignal,
): Promise<Map<string, SellerProfileSummary>> {
  const rows = await fetchSellerProfileLookupIndex(signal)
  const map = new Map<string, SellerProfileSummary>()

  await Promise.all(
    sellerIds.map(async (sellerId) => {
      const summary = await resolveSellerProfileSummary(sellerId, signal, rows)
      if (summary) map.set(sellerId, summary)
    }),
  )

  return map
}
