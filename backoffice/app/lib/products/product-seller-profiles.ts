import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import type { AdminUserProfileRow } from '@/app/lib/user-profiles-gateway-response'

export type SellerProfileSummary = {
  displayName: string
  profileId: number
  avatarUrl?: string
  username?: string
  email?: string
  userId?: string
  location?: string
  dni?: string
  memberSince?: string
  adminStatus: AdminUserProfileRow['adminStatus']
}

export function isProductSellerIdPresent(sellerId: string | undefined): boolean {
  const key = sellerId?.trim()
  return Boolean(key && key !== '—')
}

export function resolveSellerProfileModerationTarget(
  profile: SellerProfileSummary | null | undefined,
): { userProfileId: number; userId: string } | null {
  if (!profile) return null
  const userId = profile.userId?.trim()
  if (!userId) return null
  return { userProfileId: profile.profileId, userId }
}

export function sellerProfileSummaryFromRow(profile: AdminUserProfileRow): SellerProfileSummary {
  const displayName = `${profile.firstName} ${profile.lastName}`.trim() || profile.username
  const location = profile.location?.trim()
  const dni = profile.dni?.trim()
  const userId = profile.userId?.trim()

  return {
    displayName,
    profileId: profile.id,
    avatarUrl: profile.imageUri,
    username: profile.username.trim() || undefined,
    email: profile.email?.trim() || undefined,
    userId: userId && userId.length > 0 ? userId : undefined,
    location: location && location !== '—' && location.length > 0 ? location : undefined,
    dni: dni && dni !== '—' && dni.length > 0 ? dni : undefined,
    memberSince: profile.createdAt?.trim() || undefined,
    adminStatus: profile.adminStatus,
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
