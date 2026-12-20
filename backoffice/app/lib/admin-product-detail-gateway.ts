/**
 * Normaliza `AdminProductResponseDto` del gateway al borrador de UI de detalle admin.
 */

import type { ProductDetailDraft } from '@/app/components/product-detail/types'
import type { components } from '@/app/lib/gateway/openapi-types'
import { PRODUCT_CATEGORY_KEYS } from '@/app/lib/products/product-category'
import { z } from 'zod'

export type AdminUpdateProductRequestDto = components['schemas']['AdminUpdateProductRequestDto']

const categoryEnum = z.enum(PRODUCT_CATEGORY_KEYS)

export const adminUpdateProductRequestSchema = z.object({
  category: categoryEnum,
  title: z.string().min(1),
  description: z.string(),
  imageUris: z.array(z.string()).optional(),
  unitPrice: z.number(),
  stock: z.number().int(),
  status: z.enum(['active', 'paused']),
  adminStatus: z.enum(['allowed', 'blocked']),
})

export type AdminUpdateProductRequestParsed = z.infer<typeof adminUpdateProductRequestSchema>

const adminProductResponseSchema = z.object({
  id: z.coerce.number().int(),
  sellerId: z.preprocess((v) => {
    if (v == null) return ''
    const s = String(v).trim()
    return s === '' ? '—' : s
  }, z.string()),
  category: categoryEnum,
  title: z.string().min(1),
  description: z.string().default(''),
  imageUris: z.array(z.string()).default([]),
  unitPrice: z.coerce.number(),
  stock: z.coerce.number().int(),
  status: z.enum(['active', 'paused']),
  adminStatus: z.enum(['allowed', 'blocked']),
  createdAt: z.string().optional().default(''),
  updatedAt: z.string().optional().default(''),
})

export type AdminProductResponseParsed = z.infer<typeof adminProductResponseSchema>

export function parseAdminProductResponseJson(json: unknown): ProductDetailDraft | null {
  const parsed = adminProductResponseSchema.safeParse(json)
  if (!parsed.success) return null

  const dto = parsed.data
  const id = String(dto.id)
  const images = dto.imageUris.map((src, i) => ({
    id: `${id}-img-${i}`,
    src,
  }))

  const physicalOut = dto.stock <= 0

  return {
    id,
    name: dto.title.trim(),
    status: physicalOut ? 'out_of_stock' : 'in_stock',
    featured: false,
    stock: dto.stock,
    sellerPublicationStatus: dto.status,
    createdAt: dto.createdAt || undefined,
    updatedAt: dto.updatedAt || undefined,
    sellerId: dto.sellerId,
    categoryKey: dto.category,
    adminStatus: dto.adminStatus,
    media: { images },
    pricing: {
      /** Misma unidad que el OpenAPI (`unitPrice` en pesos ARS enteros). */
      priceArs: dto.unitPrice,
    },
    story: {
      curatedDescription: dto.description.trim(),
    },
    putBaseline: {
      category: dto.category,
      stock: dto.stock,
      sellerStatus: dto.status,
      adminStatus: dto.adminStatus,
    },
  }
}

export const MISSING_PUT_BASELINE_ERROR = 'MISSING_PUT_BASELINE'

/** Arma el body de `PUT /api/admin/products/{id}` a partir del borrador de pantalla. */
export function draftToAdminUpdateProductRequest(draft: ProductDetailDraft): AdminUpdateProductRequestDto {
  const b = draft.putBaseline
  if (!b) {
    throw new Error(MISSING_PUT_BASELINE_ERROR)
  }
  const imageUris = draft.media.images.map((i) => i.src.trim()).filter((s) => s.length > 0)
  return {
    category: b.category,
    title: draft.name.trim(),
    description: draft.story.curatedDescription.trim(),
    imageUris: imageUris.length > 0 ? imageUris : undefined,
    unitPrice: draft.pricing.priceArs,
    stock: b.stock,
    status: b.sellerStatus,
    adminStatus: b.adminStatus,
  }
}
