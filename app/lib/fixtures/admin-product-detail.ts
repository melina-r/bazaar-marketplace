import type { ProductDetailDraft } from '@/app/components/product-detail'
import type { components } from '@/app/lib/gateway/openapi-types'

export type AdminProductDetailFixture = ProductDetailDraft

/** Respuesta `AdminProductResponseDto` cuando no hay gateway (Storybook / dev sin `BAZAAR_GATEWAY_BASE_URL`). */
export function adminGatewayProductDetailResponseFixture(id: string): components['schemas']['AdminProductResponseDto'] {
  const n = Number(id)
  const numId = Number.isFinite(n) && n > 0 ? n : 1
  const now = new Date().toISOString()
  return {
    id: numId,
    sellerId: 'demo-seller',
    category: 'fashion',
    title: `Producto demo (${id})`,
    description:
      'Descripción de ejemplo alineada al contrato del gateway. Editá y guardá para probar el flujo admin.',
    imageUris: [
      'https://picsum.photos/seed/product-main/1400/1000',
      'https://picsum.photos/seed/product-zoom/1400/1000',
    ],
    unitPrice: 14500,
    stock: 12,
    status: 'active',
    adminStatus: 'allowed',
    createdAt: now,
    updatedAt: now,
  }
}

/** Fixture compartido: detalle admin de producto (solo UI / tests que no pasan por el BFF). */
export function adminProductDetailFixture(id: string): AdminProductDetailFixture {
  const now = new Date().toISOString()
  return {
    id,
    name: `Producto ${id}`,
    status: 'in_stock',
    featured: true,
    stock: 12,
    sellerPublicationStatus: 'active',
    createdAt: now,
    updatedAt: now,
    sellerId: 'demo-seller',
    categoryLabel: 'Moda',
    adminStatus: 'allowed',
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
    putBaseline: {
      category: 'fashion',
      stock: 12,
      sellerStatus: 'active',
      adminStatus: 'allowed',
    },
  }
}

