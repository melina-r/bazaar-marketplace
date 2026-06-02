import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import type { AdminUserProfileRow } from '@/app/lib/user-profiles-gateway-response'

export type SellerProfileSummary = {
  displayName: string
  avatarUrl?: string
}

export function sellerProfileSummaryFromRow(profile: AdminUserProfileRow): SellerProfileSummary {
  const displayName = `${profile.firstName} ${profile.lastName}`.trim() || profile.username
  return {
    displayName,
    avatarUrl: profile.imageUri,
  }
}

export function buildSellerProfileMap(profiles: AdminUserProfileRow[]): Map<string, SellerProfileSummary> {
  const map = new Map<string, SellerProfileSummary>()
  for (const profile of profiles) {
    map.set(String(profile.id), sellerProfileSummaryFromRow(profile))
  }
  return map
}

export function applySellerProfilesToProductRows(
  rows: AdminProductRow[],
  bySellerId: Map<string, SellerProfileSummary>,
): AdminProductRow[] {
  return rows.map((row) => {
    if (!row.sellerId) return row
    const seller = bySellerId.get(row.sellerId)
    if (!seller) return row
    return {
      ...row,
      sellerName: seller.displayName,
      sellerAvatarUrl: seller.avatarUrl,
    }
  })
}
