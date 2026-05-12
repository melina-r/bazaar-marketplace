import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'

import {
  MicroserviceStatusCard,
  MicroserviceStatusCardSkeleton,
} from '@/app/components/dashboard/MicroserviceStatusCard'
import { createAppTheme } from '@/app/theme'

const meta = {
  title: 'Bazaar/Dashboard/MicroserviceStatusCard',
  component: MicroserviceStatusCard,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '30vh', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof MicroserviceStatusCard>

export default meta
type Story = StoryObj<typeof meta>

export const SkeletonEstado: Story = {
  name: 'Skeleton',
  args: {
    kind: 'gateway',
    name: 'API Gateway',
    uptimeLabel: '—',
    latencyMs: 0,
    health: 'ok',
  },
  render: () => <MicroserviceStatusCardSkeleton serviceLabel="API Gateway" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByLabelText(/cargando estado de api gateway/i)).toBeInTheDocument()
  },
}

export const Ok: Story = {
  args: {
    kind: 'gateway',
    name: 'API Gateway',
    region: 'us-east-1',
    uptimeLabel: '100%',
    latencyMs: 12,
    health: 'ok',
    spark: [0.35, 0.42, 0.4, 0.55, 0.48, 0.62],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('API Gateway')).toBeInTheDocument()
    await expect(canvas.getByText('us-east-1')).toBeInTheDocument()
    await expect(canvas.getByText(/uptime\s+100%/i)).toBeInTheDocument()
    await expect(canvas.getByText('12ms')).toBeInTheDocument()
  },
}

export const Degraded: Story = {
  args: {
    kind: 'catalog',
    name: 'Catálogo de productos',
    region: 'sa-east-1',
    uptimeLabel: '98.4%',
    latencyMs: 124,
    health: 'degraded',
    spark: [0.62, 0.58, 0.55, 0.52, 0.48, 0.44],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('124ms')).toBeInTheDocument()
    await expect(canvas.getByLabelText(/estado degradado/i)).toBeInTheDocument()
  },
}

export const Wishlist: Story = {
  args: {
    kind: 'wishlist',
    name: 'Wishlist',
    region: 'sa-east-1',
    uptimeLabel: '99.7%',
    latencyMs: 64,
    health: 'ok',
    spark: [0.32, 0.36, 0.42, 0.48, 0.5, 0.55],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/wishlist/i)).toBeInTheDocument()
    await expect(canvas.getByText(/uptime\s+99\.7%/i)).toBeInTheDocument()
    await expect(canvas.getByText('64ms')).toBeInTheDocument()
  },
}

export const ModoOscuro: Story = {
  parameters: { themeControllerProvider: false },
  decorators: [
    (Story) => (
      <ThemeProvider theme={createAppTheme('slate-dark')}>
        <CssBaseline />
        <Box sx={{ bgcolor: 'background.default', minHeight: '30vh', p: 2 }}>
          <Story />
        </Box>
      </ThemeProvider>
    ),
  ],
  args: {
    kind: 'carts',
    name: 'Carritos',
    region: 'global-edge',
    uptimeLabel: '99.99%',
    latencyMs: 88,
    health: 'ok',
    spark: [0.4, 0.45, 0.5, 0.55, 0.52, 0.58],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByTestId('trend-pulse')).toBeInTheDocument()
    await expect(canvas.getByText(/carritos/i)).toBeInTheDocument()
  },
}
