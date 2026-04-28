export type ProductDetailStatus = 'in_stock' | 'out_of_stock'

export type ProductDetailDraft = {
  id: string
  name: string
  status: ProductDetailStatus
  featured: boolean

  media: {
    images: { id: string; src: string; alt?: string }[]
  }

  pricing: {
    priceArs: number
    unitCostArs?: number
  }

  story: {
    curatedDescription: string
  }

  shipping: {
    freeShipping: boolean
    showroomPickup: boolean
  }
}

