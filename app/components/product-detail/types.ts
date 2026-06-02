export type ProductDetailStatus = 'in_stock' | 'out_of_stock'

/** Estado de publicación del vendedor en el catálogo (`AdminProductResponseDto.status`). */
export type SellerPublicationStatus = 'active' | 'paused'

/** Campos del GET admin que el PUT reenvía (`stock`, `status`, `adminStatus` editables en detalle). */
export type ProductDetailPutBaseline = {
  category: 'electronics' | 'fashion' | 'home' | 'books' | 'toys' | 'sports' | 'beauty' | 'automotive' | 'other'
  stock: number
  sellerStatus: 'active' | 'paused'
  adminStatus: 'allowed' | 'blocked'
}

export type ProductDetailDraft = {
  id: string
  name: string
  /** Derivado del stock físico (`stock === 0`); preferir `stock` + `sellerPublicationStatus` en UI nueva. */
  status: ProductDetailStatus
  featured: boolean
  /** Unidades en inventario (`AdminProductResponseDto.stock`). */
  stock: number
  sellerPublicationStatus: SellerPublicationStatus
  /** ISO 8601 del gateway. */
  createdAt?: string
  updatedAt?: string
  /** `sellerId` del gateway (listado admin). */
  sellerId?: string
  /** Categoría del gateway (`electronics`, `fashion`, …). */
  categoryKey?: ProductDetailPutBaseline['category']
  /** `adminStatus` del gateway (`AdminProductResponseDto`). */
  adminStatus?: 'allowed' | 'blocked'

  media: {
    images: { id: string; src: string; alt?: string }[]
  }

  pricing: {
    priceArs: number
  }

  story: {
    curatedDescription: string
  }

  /** Si falta (p. ej. fixture viejo), el guardado admin no puede armar el body del gateway. */
  putBaseline?: ProductDetailPutBaseline
}
