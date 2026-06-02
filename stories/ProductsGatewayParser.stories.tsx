import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import { parseProductsGatewayResponse } from '@/app/lib/products-gateway-response'

/** Ancla CSF: la lógica vive en `play`; no hace falta UI. */
function ProductsGatewayParserStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/ProductsGatewayParser',
  component: ProductsGatewayParserStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof ProductsGatewayParserStoryShell>

export default meta
type Story = StoryObj<typeof meta>

const validEnvelope = {
  data: [
    {
      id: 1,
      sellerId: 'seller-1',
      category: 'books' as const,
      title: 'A',
      description: 'd',
      imageUris: [],
      unitPrice: 10,
      stock: 1,
      status: 'active' as const,
      adminStatus: 'allowed' as const,
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z',
    },
  ],
  pagination: { page: 1, pageSize: 5, total: 9, totalPages: 1, hasMore: false },
}

export const Envelope: Story = {
  play: async () => {
    const r = parseProductsGatewayResponse(validEnvelope)
    await expect(r.rows).toHaveLength(1)
    await expect(r.total).toBe(9)
    await expect(r.pageSize).toBe(5)
  },
}

export const JsonInvalido: Story = {
  play: async () => {
    const r = parseProductsGatewayResponse(null)
    await expect(r.rows).toHaveLength(0)
    await expect(r.total).toBe(0)
    await expect(r.pageSize).toBe(5)
  },
}

function envelopeWithOne(row: (typeof validEnvelope)['data'][number]) {
  return {
    data: [row],
    pagination: { page: 1, pageSize: 5, total: 1, totalPages: 1, hasMore: false },
  }
}

/** Ramas `rowStatus`, `rowSecondary` y `unitPrice` no finito (`Infinity` pasa Zod; `NaN` no). */
export const VariantesFilaProducto: Story = {
  play: async () => {
    const baseRow = validEnvelope.data[0]
    type Row = (typeof validEnvelope)['data'][number]

    const bloqueAdmin = parseProductsGatewayResponse(
      envelopeWithOne({ ...baseRow, adminStatus: 'blocked' } as unknown as Row),
    )
    await expect(bloqueAdmin.rows[0].status).toBe('disabled_by_admin')
    await expect(bloqueAdmin.rows[0].secondaryAction).toBe('approve')

    const permitido = parseProductsGatewayResponse(envelopeWithOne({ ...baseRow, adminStatus: 'allowed' } as Row))
    await expect(permitido.rows[0].secondaryAction).toBe('disable')

    const sinStock = parseProductsGatewayResponse(envelopeWithOne({ ...baseRow, stock: 0 } as Row))
    await expect(sinStock.rows[0].status).toBe('out_of_stock')

    const pausado = parseProductsGatewayResponse(
      envelopeWithOne({ ...baseRow, status: 'paused', stock: 25 } as unknown as Row),
    )
    await expect(pausado.rows[0].status).toBe('paused_by_seller')

    const precioNoFinito = parseProductsGatewayResponse(
      envelopeWithOne({ ...baseRow, unitPrice: Number.POSITIVE_INFINITY } as Row),
    )
    await expect(precioNoFinito.rows[0].priceCents).toBe(0)
  },
}
