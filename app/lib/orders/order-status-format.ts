/**
 * Formato y color semántico de estados de orden / fulfillment.
 * Centraliza el mapeo usado por la tabla, el detalle y el historial.
 */

import type { StatusChipTone } from '@/app/lib/ui/status-chip-colors'

/** Tono semántico (legible en todos los themes) según el estado de la orden. */
export function orderStatusTone(status: string): StatusChipTone {
  switch (status.trim().toLowerCase()) {
    case 'pending':
      return 'warning'
    case 'paid':
      return 'info'
    case 'shipped':
      return 'brand'
    case 'delivered':
    case 'completed':
    case 'fulfilled':
      return 'success'
    case 'cancelled':
    case 'canceled':
    case 'rejected':
      return 'error'
    default:
      return 'neutral'
  }
}

export const KNOWN_ORDER_STATUS_KEYS = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'] as const

export type KnownOrderStatusKey = (typeof KNOWN_ORDER_STATUS_KEYS)[number]

/** `true` si el estado tiene una clave i18n conocida en `orders.status.*`. */
export function isKnownOrderStatusKey(status: string): status is KnownOrderStatusKey {
  return (KNOWN_ORDER_STATUS_KEYS as readonly string[]).includes(status.trim().toLowerCase())
}
