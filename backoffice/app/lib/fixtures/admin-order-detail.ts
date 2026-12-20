import type {
  OrderDetailData,
  OrderHistoryEvent,
} from '@/app/components/order-detail/order-detail-types'

/** Detalle de orden de ejemplo para Storybook / desarrollo sin gateway. */
export const adminOrderDetailFixture: OrderDetailData = {
  id: 1042,
  buyerId: 'firebase-uid-buyer-7c3a91',
  totalAmount: 48900,
  status: 'shipped',
  shippingAddress: 'Av. Siempreviva 742, Springfield, Buenos Aires',
  createdAt: '2025-05-09T14:21:00.000Z',
  updatedAt: '2025-05-11T09:05:00.000Z',
  items: [
    {
      id: 1,
      sellerId: 'firebase-uid-seller-a1',
      productId: 'prod-electronics-9981',
      title: 'Auriculares inalámbricos Bazaar X',
      quantity: 1,
      unitPrice: 32900,
    },
    {
      id: 2,
      sellerId: 'firebase-uid-seller-b2',
      productId: 'prod-home-4410',
      title: 'Lámpara de escritorio LED',
      quantity: 2,
      unitPrice: 8000,
    },
  ],
  fulfillments: [
    {
      id: 11,
      sellerId: 'firebase-uid-seller-a1',
      status: 'shipped',
      trackingCode: 'AR-CORREO-558210',
      createdAt: '2025-05-10T10:00:00.000Z',
      updatedAt: '2025-05-11T09:05:00.000Z',
    },
    {
      id: 12,
      sellerId: 'firebase-uid-seller-b2',
      status: 'pending',
      trackingCode: null,
      createdAt: '2025-05-10T10:02:00.000Z',
      updatedAt: '2025-05-10T10:02:00.000Z',
    },
  ],
}

export const adminOrderHistoryFixture: OrderHistoryEvent[] = [
  {
    level: 'order',
    fromStatus: null,
    toStatus: 'pending',
    actorType: 'buyer',
    actorId: 'firebase-uid-buyer-7c3a91',
    createdAt: '2025-05-09T14:21:00.000Z',
  },
  {
    level: 'order',
    fromStatus: 'pending',
    toStatus: 'paid',
    actorType: 'payments',
    actorId: null,
    createdAt: '2025-05-09T14:23:30.000Z',
  },
  {
    level: 'fulfillment',
    fromStatus: 'paid',
    toStatus: 'shipped',
    actorType: 'seller',
    actorId: 'firebase-uid-seller-a1',
    createdAt: '2025-05-11T09:05:00.000Z',
  },
]
