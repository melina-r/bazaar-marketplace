import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import {
  parseOrderDetailGatewayResponse,
  parseOrderHistoryGatewayResponse,
} from '@/app/lib/orders/order-detail-gateway-response'

function OrderDetailParserStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/OrderDetailGatewayParser',
  component: OrderDetailParserStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof OrderDetailParserStoryShell>

export default meta
type Story = StoryObj<typeof meta>

export const DetalleValido: Story = {
  play: async () => {
    const order = parseOrderDetailGatewayResponse({
      // `id`, `totalAmount`, `quantity` y `unitPrice` pueden llegar como string.
      id: '1042',
      buyerId: 'firebase-uid-buyer-7c3a91',
      totalAmount: '48900.00',
      status: 'shipped',
      shippingAddress: 'Av. Siempreviva 742',
      createdAt: '2025-05-09T14:21:00.000Z',
      updatedAt: '2025-05-11T09:05:00.000Z',
      items: [
        { id: 1, sellerId: 's-a1', productId: 'p-1', title: 'Auriculares', quantity: '1', unitPrice: '32900.00' },
      ],
      fulfillments: [
        {
          id: 11,
          sellerId: 's-a1',
          status: 'shipped',
          trackingCode: 'AR-558210',
          createdAt: '2025-05-10T10:00:00.000Z',
          updatedAt: '2025-05-11T09:05:00.000Z',
        },
      ],
    })

    await expect(order).not.toBeNull()
    await expect(order?.id).toBe(1042)
    await expect(order?.totalAmount).toBe(48900)
    await expect(order?.items[0].quantity).toBe(1)
    await expect(order?.items[0].unitPrice).toBe(32900)
    await expect(order?.fulfillments[0].trackingCode).toBe('AR-558210')
  },
}

export const DetalleDefaultsYInvalido: Story = {
  play: async () => {
    // Sin items/fulfillments/shippingAddress → defaults seguros.
    const minimal = parseOrderDetailGatewayResponse({
      id: 7,
      buyerId: 'b',
      totalAmount: 10,
      status: 'pending',
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z',
    })
    await expect(minimal).not.toBeNull()
    await expect(minimal?.shippingAddress).toBe('')
    await expect(minimal?.items).toHaveLength(0)
    await expect(minimal?.fulfillments).toHaveLength(0)

    // JSON con forma inesperada → null (sin throw).
    await expect(parseOrderDetailGatewayResponse({ foo: 'bar' })).toBeNull()
  },
}

export const HistorialValidoYVacio: Story = {
  play: async () => {
    const events = parseOrderHistoryGatewayResponse({
      events: [
        { level: 'order', fromStatus: null, toStatus: 'pending', actorType: 'buyer', actorId: 'b-1', createdAt: '2025-05-09T14:21:00.000Z' },
        { level: 'order', fromStatus: 'pending', toStatus: 'paid', actorType: 'payments', actorId: null, createdAt: '2025-05-09T14:23:30.000Z' },
      ],
    })
    await expect(events).toHaveLength(2)
    await expect(events[0].fromStatus).toBeNull()
    await expect(events[1].toStatus).toBe('paid')
    await expect(events[1].actorId).toBeNull()

    // Forma inesperada → arreglo vacío seguro.
    await expect(parseOrderHistoryGatewayResponse({ foo: 'bar' })).toHaveLength(0)
  },
}
