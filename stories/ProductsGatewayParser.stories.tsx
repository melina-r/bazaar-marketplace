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

export const Envelope: Story = {
  play: async () => {
    const r = parseProductsGatewayResponse({
      products: [{ id: '1', name: 'A', status: 'active' }],
      total: 9,
      pageSize: 3,
    })
    await expect(r.rows).toHaveLength(1)
    await expect(r.total).toBe(9)
    await expect(r.pageSize).toBe(3)
  },
}

export const ArrayRaiz: Story = {
  play: async () => {
    const r = parseProductsGatewayResponse([{ id: '1', name: 'A', status: 'disabled_by_admin' }])
    await expect(r.rows).toHaveLength(1)
    await expect(r.total).toBeGreaterThanOrEqual(1)
  },
}

export const JsonInvalido: Story = {
  play: async () => {
    const r = parseProductsGatewayResponse(null)
    await expect(r.rows).toHaveLength(0)
    await expect(r.total).toBe(0)
  },
}
