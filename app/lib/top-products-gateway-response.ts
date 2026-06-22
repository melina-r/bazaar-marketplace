import { z } from 'zod'

import type { BffPaginatedList } from '@/app/lib/gateway/bff-paginated-list'

export type AdminTopProductRow = {
  productId: string
  title: string
  unitsSold: number
}

export type AdminTopProductsPage = BffPaginatedList<AdminTopProductRow>

const paginationSchema = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
  hasMore: z.boolean(),
})

const entrySchema = z.object({
  productId: z.string().min(1),
  title: z.string(),
  unitsSold: z.coerce.number().int().nonnegative(),
})

const topProductsSchema = z.object({
  data: z.array(entrySchema),
  pagination: paginationSchema,
})

const DEFAULT_PAGE_SIZE = 10

function emptyPage(): AdminTopProductsPage {
  return { rows: [], total: 0, page: 1, pageSize: DEFAULT_PAGE_SIZE }
}

export function parseTopProductsGatewayResponse(json: unknown): AdminTopProductsPage {
  const parsed = topProductsSchema.safeParse(json)
  if (!parsed.success) return emptyPage()

  const { data, pagination } = parsed.data
  return {
    rows: data.map((row) => ({
      productId: row.productId,
      title: row.title.trim() || row.productId,
      unitsSold: row.unitsSold,
    })),
    total: Math.max(0, pagination.total),
    page: Math.max(1, pagination.page),
    pageSize: Math.max(1, pagination.pageSize),
  }
}
