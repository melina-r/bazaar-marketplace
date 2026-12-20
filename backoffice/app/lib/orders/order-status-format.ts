import type { StatusChipTone } from '@/app/lib/ui/status-chip-colors'
import { normalizeOrderStatusKey } from '@/app/lib/orders/order-status-api'

export type { OrderStatusI18nSlug } from '@/app/lib/orders/order-status-api'
export {
  ADMIN_ORDER_STATUS_API,
  ORDER_LIST_FILTERS,
  normalizeOrderStatusKey,
  orderListFilterToApiParam,
  orderStatusTranslationKey,
  translateOrderStatus,
  type AdminOrderStatusApi,
  type OrderListFilter,
} from '@/app/lib/orders/order-status-api'

/** Tono semántico (legible en todos los themes) según el estado de la orden. */
export function orderStatusTone(status: string): StatusChipTone {
  const slug = normalizeOrderStatusKey(status)
  switch (slug) {
    case 'pending':
      return 'warning'
    case 'confirmed':
    case 'paid':
      return 'info'
    case 'shipped':
      return 'brand'
    case 'delivered':
      return 'success'
    case 'rejected':
      return 'error'
    case 'cancelled':
      return 'warning'
    case 'refund_in_progress':
    case 'refund_processed':
      return 'warning'
    default:
      return 'neutral'
  }
}

export function isKnownOrderStatusKey(status: string): boolean {
  return normalizeOrderStatusKey(status) !== null
}
