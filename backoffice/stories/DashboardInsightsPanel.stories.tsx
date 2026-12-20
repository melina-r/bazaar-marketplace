import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'

import { http, HttpResponse } from 'msw'

import { DashboardInsightsPanel } from '@/app/components/dashboard/DashboardInsightsPanel'
import { createAppTheme } from '@/app/theme'
import { adminOrderMetricsFixture } from '@/app/lib/fixtures/admin-order-metrics'
import { adminTopProductsFixture } from '@/app/lib/fixtures/admin-top-products'
import { adminUserMetricsFixture } from '@/app/lib/fixtures/admin-user-metrics'

const metricsHandlers = [
  http.get('/api/gateway/admin/metrics/users', () => HttpResponse.json(adminUserMetricsFixture)),
  http.get('/api/gateway/admin/metrics/orders', () => HttpResponse.json(adminOrderMetricsFixture)),
  http.get('/api/gateway/admin/metrics/top-products', () => HttpResponse.json(adminTopProductsFixture)),
]

const meta = {
  title: 'Bazaar/Dashboard/DashboardInsightsPanel',
  component: DashboardInsightsPanel,
  parameters: {
    layout: 'padded',
    msw: { handlers: metricsHandlers },
  },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', maxWidth: 960, p: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof DashboardInsightsPanel>

export default meta
type Story = StoryObj<typeof meta>

export const Cargado: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText(/recent activity/i, {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(await canvas.findByText(/1,284/, {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(await canvas.findByText(/526/, {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(await canvas.findByText(/reloj cerámico minimal/i, {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(await canvas.findByText(/bolso cuero orgánico/i, {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(await canvas.findByText(/escultura/i, {}, { timeout: 8000 })).toBeInTheDocument()
  },
}

export const ErrorCarga: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/metrics/users', () => new HttpResponse(null, { status: 503 })),
        http.get('/api/gateway/admin/metrics/orders', () => HttpResponse.json(adminOrderMetricsFixture)),
        http.get('/api/gateway/admin/metrics/top-products', () => HttpResponse.json(adminTopProductsFixture)),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      await canvas.findByText(/could not load recent activity|no pudimos cargar la actividad reciente/i, {}, { timeout: 8000 }),
    ).toBeInTheDocument()
  },
}

export const SinTopProducts: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/metrics/users', () => HttpResponse.json(adminUserMetricsFixture)),
        http.get('/api/gateway/admin/metrics/orders', () => HttpResponse.json(adminOrderMetricsFixture)),
        http.get('/api/gateway/admin/metrics/top-products', () =>
          HttpResponse.json({
            data: [],
            pagination: { page: 1, pageSize: 3, total: 0, totalPages: 0, hasMore: false },
          }),
        ),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText(/no sales recorded in the period/i, {}, { timeout: 8000 })).toBeInTheDocument()
  },
}

export const SinEstadosDeOrden: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/metrics/users', () => HttpResponse.json(adminUserMetricsFixture)),
        http.get('/api/gateway/admin/metrics/orders', () =>
          HttpResponse.json({
            totalOrdersOverall: 0,
            ordersByStatus: {},
            ordersByInterval: {},
            amountTransactedByInterval: {},
          }),
        ),
        http.get('/api/gateway/admin/metrics/top-products', () => HttpResponse.json(adminTopProductsFixture)),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      await canvas.findByText(/no status data|sin datos de estado/i, {}, { timeout: 8000 }),
    ).toBeInTheDocument()
  },
}

export const ModoOscuro: Story = {
  parameters: { themeControllerProvider: false },
  decorators: [
    (Story) => (
      <ThemeProvider theme={createAppTheme('slate-dark')}>
        <CssBaseline />
        <Box sx={{ bgcolor: 'background.default', maxWidth: 960, p: 2 }}>
          <Story />
        </Box>
      </ThemeProvider>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText(/recent activity/i, {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(await canvas.findByText(/reloj cerámico minimal/i, {}, { timeout: 8000 })).toBeInTheDocument()
  },
}
