/**
 * Tipos de dominio del detalle de orden (presentacional / Storybook-first).
 * Alineados a `OrderDetailResponseDto` + `OrderHistoryResponseDto` del gateway.
 */

export type OrderItem = {
  id: number
  sellerId: string
  productId: string
  title: string
  quantity: number
  /** Precio unitario en pesos (unidad mayor, tal como el gateway). */
  unitPrice: number
}

export type OrderFulfillment = {
  id: number
  sellerId: string
  status: string
  trackingCode?: string | null
  createdAt: string
  updatedAt: string
}

export type OrderHistoryEvent = {
  /** Nivel del evento: `order` o `fulfillment`. */
  level: string
  fromStatus?: string | null
  toStatus: string
  actorType: string
  actorId?: string | null
  createdAt: string
}

export type OrderDetailData = {
  id: number
  buyerId: string
  /** Total de la orden en pesos. */
  totalAmount: number
  status: string
  shippingAddress: string
  createdAt: string
  updatedAt: string
  items: OrderItem[]
  fulfillments: OrderFulfillment[]
}
