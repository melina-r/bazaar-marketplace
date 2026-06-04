import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import { parseOrdersGatewayResponse } from '@/app/lib/orders-gateway-response'

function OrdersParserStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/OrdersGatewayParser',
  component: OrdersParserStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof OrdersParserStoryShell>

export default meta
type Story = StoryObj<typeof meta>

export const Valido: Story = {
  play: async () => {
    const page = parseOrdersGatewayResponse({
      data: [
        { id: 1024, buyerId: 'buyer-1', totalAmount: 48900, status: 'paid', createdAt: '2026-05-21T14:30:00.000Z' },
        // El gateway real envía `totalAmount` (y a veces `id`) como string → debe coercionarse.
        { id: '1023', buyerId: 'buyer-2', totalAmount: '5.00', status: 'PENDING', createdAt: '2026-05-20T09:05:00.000Z' },
      ],
      pagination: { page: 2, pageSize: 10, total: 42, totalPages: 5, hasMore: true },
    })

    await expect(page.rows).toHaveLength(2)
    // El id numérico del gateway se normaliza a string para la fila.
    await expect(page.rows[0].id).toBe('1024')
    await expect(page.rows[0].buyerId).toBe('buyer-1')
    await expect(page.rows[0].totalAmount).toBe(48900)
    // `id` y `totalAmount` en string se coercionan correctamente.
    await expect(page.rows[1].id).toBe('1023')
    await expect(page.rows[1].totalAmount).toBe(5)
    await expect(page.total).toBe(42)
    await expect(page.page).toBe(2)
    await expect(page.pageSize).toBe(10)
  },
}

export const InvalidoDevuelveVacio: Story = {
  play: async () => {
    // JSON con forma inesperada → lista vacía segura (sin throw).
    const fromGarbage = parseOrdersGatewayResponse({ foo: 'bar' })
    await expect(fromGarbage.rows).toHaveLength(0)
    await expect(fromGarbage.total).toBe(0)
    await expect(fromGarbage.page).toBe(1)

    // `id` no numérico viola el schema → también cae a vacío.
    const badId = parseOrdersGatewayResponse({
      data: [{ id: 'x', buyerId: 'b', totalAmount: 1, status: 'paid', createdAt: '' }],
      pagination: { page: 1, pageSize: 10, total: 1, totalPages: 1, hasMore: false },
    })
    await expect(badId.rows).toHaveLength(0)

    // Totales negativos se normalizan a 0.
    const negative = parseOrdersGatewayResponse({
      data: [],
      pagination: { page: 1, pageSize: 10, total: -5, totalPages: 0, hasMore: false },
    })
    await expect(negative.total).toBe(0)
  },
}
