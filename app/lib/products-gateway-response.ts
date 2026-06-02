/**
 * Normaliza respuestas del gateway admin de productos (`MultipleAdminProductsResponseDto`).
 *
 * Validación en runtime con [Zod](https://zod.dev/).
 */

import type { AdminProductRow, ProductRowSecondaryAction, ProductRowStatus } from '@/app/components/table/product-table/ui/ProductRow'
import type { BffPaginatedList } from '@/app/lib/gateway/bff-paginated-list'
import { z } from 'zod'

/** Listado de productos admin tal como lo consume el directorio (tabla + totales). */
export type AdminProductListPage = BffPaginatedList<AdminProductRow>

const categoryEnum = z.enum([
  'electronics',
  'fashion',
  'home',
  'books',
  'toys',
  'sports',
  'beauty',
  'automotive',
  'other',
])

const adminProductRowSchema = z.object({
  id: z.number().int(),
  sellerId: z.string().min(1),
  category: categoryEnum,
  title: z.string().min(1),
  description: z.string(),
  imageUris: z.array(z.string()),
  unitPrice: z.number(),
  stock: z.number().int(),
  status: z.enum(['active', 'paused']),
  adminStatus: z.enum(['allowed', 'blocked']),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const paginationSchema = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
  hasMore: z.boolean(),
})

const multipleAdminProductsSchema = z.object({
  data: z.array(adminProductRowSchema),
  pagination: paginationSchema,
})

/** Etiquetas ES para `category` del gateway (listado admin y detalle). */
export const ADMIN_PRODUCT_CATEGORY_LABELS: Record<z.infer<typeof categoryEnum>, string> = {
  electronics: 'Electrónica',
  fashion: 'Moda',
  home: 'Hogar',
  books: 'Libros',
  toys: 'Juguetes',
  sports: 'Deportes',
  beauty: 'Belleza',
  automotive: 'Automotor',
  other: 'Otros',
}

function rowStatus(dto: z.infer<typeof adminProductRowSchema>): ProductRowStatus {
  if (dto.adminStatus === 'blocked') return 'disabled_by_admin'
  if (dto.status === 'paused') return 'paused_by_seller'
  if (dto.stock <= 0) return 'out_of_stock'
  return 'active'
}

function rowSecondary(dto: z.infer<typeof adminProductRowSchema>): ProductRowSecondaryAction | undefined {
  if (dto.adminStatus === 'blocked') return 'approve'
  return 'disable'
}

/** `unitPrice` del gateway en pesos (unidad mayor); la tabla usa centavos para `formatMoney`. */
function unitPriceToPriceCents(unitPrice: number): number {
  if (!Number.isFinite(unitPrice)) return 0
  return Math.round(unitPrice * 100)
}

function gatewayDtoToAdminRow(dto: z.infer<typeof adminProductRowSchema>): AdminProductRow {
  const imageUrl = dto.imageUris[0]?.trim()
  return {
    id: String(dto.id),
    name: dto.title.trim(),
    status: rowStatus(dto),
    secondaryAction: rowSecondary(dto),
    category: ADMIN_PRODUCT_CATEGORY_LABELS[dto.category],
    sellerId: dto.sellerId,
    currency: 'ARS',
    imageUrl: imageUrl && imageUrl.length > 0 ? imageUrl : undefined,
    priceCents: unitPriceToPriceCents(dto.unitPrice),
  }
}

const PRODUCTS_LIST_DEFAULT_PAGE_SIZE = 5

function emptyList(): AdminProductListPage {
  return {
    rows: [],
    total: 0,
    page: 1,
    pageSize: PRODUCTS_LIST_DEFAULT_PAGE_SIZE,
  }
}

export function parseProductsGatewayResponse(json: unknown): AdminProductListPage {
  const parsed = multipleAdminProductsSchema.safeParse(json)
  if (!parsed.success) return emptyList()

  const { data, pagination } = parsed.data
  const rows: AdminProductRow[] = []
  for (const item of data) {
    rows.push(gatewayDtoToAdminRow(item))
  }

  return {
    rows,
    total: Math.max(0, pagination.total),
    page: Math.max(1, pagination.page),
    pageSize: Math.max(1, pagination.pageSize),
  }
}
