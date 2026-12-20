/**
 * Normaliza respuestas del gateway admin de órdenes (`OrdersListResponseDto`).
 *
 * Validación en runtime con [Zod](https://zod.dev/).
 */

import { z } from 'zod'

import type { BffPaginatedList } from '@/app/lib/gateway/bff-paginated-list'

export type AdminOrderRow = {
  id: string
  buyerId: string
  /** Monto total en pesos (tal como viene del gateway). */
  totalAmount: number
  status: string
  createdAt: string
}

export type AdminOrderListPage = BffPaginatedList<AdminOrderRow>

const paginationSchema = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
  hasMore: z.boolean(),
})

const orderSummarySchema = z.object({
  // El gateway puede enviar `id` como número o string numérico.
  id: z.coerce.number().int(),
  buyerId: z.string().min(1),
  // `totalAmount` llega como decimal en string (p. ej. "5.00"); lo coercionamos a número.
  totalAmount: z.coerce.number(),
  status: z.string().min(1),
  createdAt: z.string(),
})

const ordersListSchema = z.object({
  data: z.array(orderSummarySchema),
  pagination: paginationSchema,
})

const ORDERS_LIST_DEFAULT_PAGE_SIZE = 10

function emptyList(): AdminOrderListPage {
  return {
    rows: [],
    total: 0,
    page: 1,
    pageSize: ORDERS_LIST_DEFAULT_PAGE_SIZE,
  }
}

export function parseOrdersGatewayResponse(json: unknown): AdminOrderListPage {
  const parsed = ordersListSchema.safeParse(json)
  if (!parsed.success) return emptyList()

  const { data, pagination } = parsed.data
  const rows: AdminOrderRow[] = data.map((item) => ({
    id: String(item.id),
    buyerId: item.buyerId,
    totalAmount: item.totalAmount,
    status: item.status,
    createdAt: item.createdAt,
  }))

  return {
    rows,
    total: Math.max(0, pagination.total),
    page: Math.max(1, pagination.page),
    pageSize: Math.max(1, pagination.pageSize),
  }
}
