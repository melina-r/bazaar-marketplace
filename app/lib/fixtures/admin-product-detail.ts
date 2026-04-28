import type { ProductDetailDraft } from '@/app/components/product-detail'

export type AdminProductDetailFixture = ProductDetailDraft

/** Fixture compartido: detalle admin de producto. */
export function adminProductDetailFixture(id: string): AdminProductDetailFixture {
  return {
    id,
    name: `Producto ${id}`,
    status: 'in_stock',
    featured: true,
    media: {
      images: [
        { id: 'i1', src: 'https://picsum.photos/seed/product-main/1400/1000', alt: 'Imagen principal' },
        { id: 'i2', src: 'https://picsum.photos/seed/product-zoom/1400/1000', alt: 'Detalle' },
      ],
    },
    pricing: { priceArs: 14500, unitCostArs: 6200 },
    story: {
      curatedDescription:
        'Inspirado en los tonos tierra de los Valles Calchaquíes, esta pieza combina materiales nobles con un tejido artesanal único.',
    },
    shipping: { freeShipping: true, showroomPickup: true },
  }
}

