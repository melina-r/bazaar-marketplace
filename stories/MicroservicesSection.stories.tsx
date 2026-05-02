import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { MicroservicesSection } from '@/app/components/dashboard/MicroservicesSection'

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

export const Default: Story = {
  args: {
    items: [
      {
        kind: 'gateway',
        name: 'API Gateway',
        region: 'us-east-1',
        uptimeLabel: '100%',
        latencyMs: 12,
        health: 'ok',
        spark: [0.35, 0.42, 0.4, 0.55, 0.48, 0.62],
      },
      {
        kind: 'auth',
        name: 'Autenticación',
        region: 'us-east-1',
        uptimeLabel: '99.9%',
        latencyMs: 45,
        health: 'ok',
        spark: [0.55, 0.52, 0.58, 0.6, 0.57, 0.63],
      },
      {
        kind: 'catalog',
        name: 'Catálogo de Productos',
        region: 'sa-east-1',
        uptimeLabel: '98.4%',
        latencyMs: 124,
        health: 'degraded',
        spark: [0.62, 0.58, 0.55, 0.52, 0.48, 0.44],
      },
      {
        kind: 'payments',
        name: 'Pasarela de Pagos',
        region: 'global-edge',
        uptimeLabel: '99.99%',
        latencyMs: 180,
        health: 'ok',
        spark: [0.45, 0.5, 0.52, 0.54, 0.53, 0.56],
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/microservicios/i)).toBeInTheDocument()
    await expect(canvas.getByText('API Gateway')).toBeInTheDocument()
    await expect(canvas.getByText('Catálogo de Productos')).toBeInTheDocument()
  },
}
