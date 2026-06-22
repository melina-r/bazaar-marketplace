import type { TranslationKey } from '@/app/i18n/messages/types'

/** Valores de `status` aceptados por `GET /api/admin/orders?status=`. */
export const ADMIN_ORDER_STATUS_API = [
  'PENDING',
  'CONFIRMED',
  'REJECTED',
  'CANCELLED',
  'REFUND_IN_PROGRESS',
  'REFUND_PROCESSED',
  'DELIVERED',
] as const

export type AdminOrderStatusApi = (typeof ADMIN_ORDER_STATUS_API)[number]

export const ORDER_LIST_FILTERS = [
  'all',
  'pending',
  'confirmed',
  'rejected',
  'cancelled',
  'refund_in_progress',
  'refund_processed',
  'delivered',
] as const

export type OrderListFilter = (typeof ORDER_LIST_FILTERS)[number]

const FILTER_TO_API: Record<Exclude<OrderListFilter, 'all'>, AdminOrderStatusApi> = {
  pending: 'PENDING',
  confirmed: 'CONFIRMED',
  rejected: 'REJECTED',
  cancelled: 'CANCELLED',
  refund_in_progress: 'REFUND_IN_PROGRESS',
  refund_processed: 'REFUND_PROCESSED',
  delivered: 'DELIVERED',
}

export type OrderStatusI18nSlug =
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'cancelled'
  | 'refund_in_progress'
  | 'refund_processed'
  | 'delivered'
  | 'paid'
  | 'shipped'

const STATUS_SLUG_MAP: Record<string, OrderStatusI18nSlug> = {
  pending: 'pending',
  confirmed: 'confirmed',
  rejected: 'rejected',
  cancelled: 'cancelled',
  canceled: 'cancelled',
  refund_in_progress: 'refund_in_progress',
  refund_processed: 'refund_processed',
  delivered: 'delivered',
  paid: 'confirmed',
  shipped: 'delivered',
  completed: 'delivered',
  fulfilled: 'delivered',
}

/** Query `status` del listado admin; `undefined` cuando el filtro es "todos". */
export function orderListFilterToApiParam(filter: OrderListFilter): AdminOrderStatusApi | undefined {
  if (filter === 'all') return undefined
  return FILTER_TO_API[filter]
}

/** Normaliza cualquier estado del gateway (UPPER_CASE o legacy lowercase) a slug i18n. */
export function normalizeOrderStatusKey(status: string): OrderStatusI18nSlug | null {
  const normalized = status.trim().toLowerCase().replace(/-/g, '_')
  return STATUS_SLUG_MAP[normalized] ?? null
}

export function orderStatusTranslationKey(status: string): TranslationKey | null {
  const slug = normalizeOrderStatusKey(status)
  if (!slug) return null
  return `orders.status.${slug}` as TranslationKey
}

export function translateOrderStatus(
  status: string,
  t: (key: TranslationKey, params?: Record<string, string | number>) => string,
): string {
  const key = orderStatusTranslationKey(status)
  return key ? t(key) : status
}
