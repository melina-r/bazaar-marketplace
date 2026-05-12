import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { MicroservicesSection } from '@/app/components/dashboard/MicroservicesSection'
import { MICROSERVICES_REGION_CAPTION } from '@/app/lib/dashboard-microservices-health'

const meta = {
  title: 'Bazaar/Dashboard/MicroservicesSection',
  component: MicroservicesSection,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '40vh', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof MicroservicesSection>

export default meta
type Story = StoryObj<typeof meta>

export const CargandoTarjetas: Story = {
  args: {
    items: [
      { loading: true, kind: 'gateway', name: 'API Gateway' },
      { loading: true, kind: 'catalog', name: 'Catálogo (productos)' },
      { loading: true, kind: 'profiles', name: 'Perfiles' },
      { loading: true, kind: 'carts', name: 'Carritos' },
      { loading: true, kind: 'wishlist', name: 'Wishlist' },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByLabelText(/cargando estado de api gateway/i)).toBeInTheDocument()
    await expect(canvas.getByLabelText(/cargando estado de carritos/i)).toBeInTheDocument()
    await expect(canvas.getByLabelText(/cargando estado de wishlist/i)).toBeInTheDocument()
  },
}

export const Default: Story = {
  args: {
    items: [
      {
        kind: 'gateway',
        name: 'API Gateway',
        region: MICROSERVICES_REGION_CAPTION,
        uptimeLabel: '100%',
        latencyMs: 12,
        health: 'ok',
        spark: [0.35, 0.42, 0.4, 0.55, 0.48, 0.62],
      },
      {
        kind: 'profiles',
        name: 'Perfiles',
        region: MICROSERVICES_REGION_CAPTION,
        uptimeLabel: '99.9%',
        latencyMs: 45,
        health: 'ok',
        spark: [0.55, 0.52, 0.58, 0.6, 0.57, 0.63],
      },
      {
        kind: 'catalog',
        name: 'Catálogo de productos',
        region: MICROSERVICES_REGION_CAPTION,
        uptimeLabel: '98.4%',
        latencyMs: 124,
        health: 'degraded',
        spark: [0.62, 0.58, 0.55, 0.52, 0.48, 0.44],
      },
      {
        kind: 'carts',
        name: 'Carritos',
        region: MICROSERVICES_REGION_CAPTION,
        uptimeLabel: '99.99%',
        latencyMs: 180,
        health: 'ok',
        spark: [0.45, 0.5, 0.52, 0.54, 0.53, 0.56],
      },
      {
        kind: 'wishlist',
        name: 'Wishlist',
        region: MICROSERVICES_REGION_CAPTION,
        uptimeLabel: '99.7%',
        latencyMs: 64,
        health: 'ok',
        spark: [0.32, 0.36, 0.42, 0.48, 0.5, 0.55],
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/microservicios/i)).toBeInTheDocument()
    await expect(canvas.getByText('API Gateway')).toBeInTheDocument()
    await expect(canvas.getByText('Catálogo de productos')).toBeInTheDocument()
    await expect(canvas.getByText('Wishlist')).toBeInTheDocument()
    await expect(canvas.getAllByText(MICROSERVICES_REGION_CAPTION).length).toBe(5)
  },
}
