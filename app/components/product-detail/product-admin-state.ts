import type { ProductDetailDraft, SellerPublicationStatus } from '@/app/components/product-detail/types'

export type ProductAdminStateChange = {
  stock?: number
  sellerPublicationStatus?: SellerPublicationStatus
  adminStatus?: 'allowed' | 'blocked'
}

export function applyProductAdminStateChange(
  draft: ProductDetailDraft,
  change: ProductAdminStateChange,
): ProductDetailDraft {
  const stock = change.stock ?? draft.stock
  const sellerPublicationStatus = change.sellerPublicationStatus ?? draft.sellerPublicationStatus
  const adminStatus = change.adminStatus ?? draft.adminStatus ?? 'allowed'

  return {
    ...draft,
    stock,
    sellerPublicationStatus,
    adminStatus,
    status: stock <= 0 ? 'out_of_stock' : 'in_stock',
    putBaseline: draft.putBaseline
      ? { ...draft.putBaseline, stock, sellerStatus: sellerPublicationStatus, adminStatus }
      : draft.putBaseline,
  }
}
