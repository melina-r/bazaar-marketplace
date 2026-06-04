/**
 * Normaliza el detalle e historial de una orden del gateway admin
 * (`OrderDetailResponseDto` + `OrderHistoryResponseDto`).
 *
 * Validación en runtime con [Zod](https://zod.dev/). Algunos numéricos llegan como
 * string decimal (p. ej. `"5.00"`), por eso se coercionan.
 */

import { z } from 'zod'

import type {
  OrderDetailData,
  OrderHistoryEvent,
} from '@/app/components/order-detail/order-detail-types'

/** Strings que el gateway puede mandar como `null` o ausentes. */
const nullableString = z
  .union([z.string(), z.null()])
  .optional()
  .transform((v) => (typeof v === 'string' ? v : null))

const orderItemSchema = z.object({
  id: z.coerce.number().int(),
  sellerId: z.string(),
  productId: z.string(),
  title: z.string(),
  quantity: z.coerce.number(),
  unitPrice: z.coerce.number(),
})

const fulfillmentSchema = z.object({
  id: z.coerce.number().int(),
  sellerId: z.string(),
  status: z.string(),
  trackingCode: nullableString,
  createdAt: z.string(),
  updatedAt: z.string(),
})

const orderDetailSchema = z.object({
  id: z.coerce.number().int(),
  buyerId: z.string(),
  totalAmount: z.coerce.number(),
  status: z.string(),
  shippingAddress: z.string().optional().transform((v) => v ?? ''),
  createdAt: z.string(),
  updatedAt: z.string(),
  items: z.array(orderItemSchema).optional().transform((v) => v ?? []),
  fulfillments: z.array(fulfillmentSchema).optional().transform((v) => v ?? []),
})

const historyEventSchema = z.object({
  level: z.string(),
  fromStatus: nullableString,
  toStatus: z.string(),
  actorType: z.string(),
  actorId: nullableString,
  createdAt: z.string(),
})

const historySchema = z.object({
  events: z.array(historyEventSchema).optional().transform((v) => v ?? []),
})

export function parseOrderDetailGatewayResponse(json: unknown): OrderDetailData | null {
  const parsed = orderDetailSchema.safeParse(json)
  if (!parsed.success) return null

  const d = parsed.data
  return {
    id: d.id,
    buyerId: d.buyerId,
    totalAmount: d.totalAmount,
    status: d.status,
    shippingAddress: d.shippingAddress,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    items: d.items.map((item) => ({
      id: item.id,
      sellerId: item.sellerId,
      productId: item.productId,
      title: item.title,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    })),
    fulfillments: d.fulfillments.map((f) => ({
      id: f.id,
      sellerId: f.sellerId,
      status: f.status,
      trackingCode: f.trackingCode,
      createdAt: f.createdAt,
      updatedAt: f.updatedAt,
    })),
  }
}

export function parseOrderHistoryGatewayResponse(json: unknown): OrderHistoryEvent[] {
  const parsed = historySchema.safeParse(json)
  if (!parsed.success) return []

  return parsed.data.events.map((e) => ({
    level: e.level,
    fromStatus: e.fromStatus,
    toStatus: e.toStatus,
    actorType: e.actorType,
    actorId: e.actorId,
    createdAt: e.createdAt,
  }))
}
