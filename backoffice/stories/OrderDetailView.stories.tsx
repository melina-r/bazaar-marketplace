import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'

import { OrderDetailView } from '@/app/components/order-detail/OrderDetailView'
import {
  adminOrderDetailFixture,
  adminOrderHistoryFixture,
} from '@/app/lib/fixtures/admin-order-detail'
import { createAppTheme } from '@/app/theme'

const meta = {
  title: 'Bazaar/Órdenes/OrderDetailView',
  component: OrderDetailView,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '60vh', px: { xs: 2, sm: 3 } }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof OrderDetailView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    order: adminOrderDetailFixture,
    events: adminOrderHistoryFixture,
    onBack: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)

    await expect(canvas.getByRole('heading', { name: /order #1042/i })).toBeInTheDocument()

    // Ítems con subtotal calculado (2 × 8000 = 16.000).
    await expect(canvas.getByText('Auriculares inalámbricos Bazaar X')).toBeInTheDocument()
    await expect(canvas.getByText('Lámpara de escritorio LED')).toBeInTheDocument()

    // Dirección de envío visible.
    await expect(canvas.getByText(/av\. siempreviva 742/i)).toBeInTheDocument()

    // Fulfillment sin tracking muestra el fallback.
    await expect(canvas.getByText(/no code/i)).toBeInTheDocument()

    // Historial: evento sin actorId cae en "System".
    await expect(canvas.getByText(/system/i)).toBeInTheDocument()

    // Botón volver invoca el callback.
    const backButton = canvas.getByRole('button', { name: /back to orders/i })
    await userEvent.click(backButton)
    await expect(args.onBack).toHaveBeenCalled()
  },
}

export const SinDatosOpcionales: Story = {
  args: {
    order: {
      ...adminOrderDetailFixture,
      status: 'pending',
      shippingAddress: '',
      items: [],
      fulfillments: [],
    },
    events: [],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/this order has no items/i)).toBeInTheDocument()
    await expect(canvas.getByText(/no fulfillments associated yet/i)).toBeInTheDocument()
    await expect(canvas.getByText(/no events recorded yet/i)).toBeInTheDocument()
    await expect(canvas.getByText(/no address on file/i)).toBeInTheDocument()
  },
}

export const Cargando: Story = {
  args: {
    loading: true,
    onBack: fn(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByLabelText(/loading order detail/i)).toBeInTheDocument()
  },
}

export const ConError: Story = {
  args: {
    error: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/could not load the order detail/i)).toBeInTheDocument()
  },
}

export const ModoOscuro: Story = {
  parameters: { themeControllerProvider: false },
  decorators: [
    (Story) => (
      <ThemeProvider theme={createAppTheme('slate-dark')}>
        <CssBaseline />
        <Box sx={{ bgcolor: 'background.default', minHeight: '60vh', px: { xs: 2, sm: 3 } }}>
          <Story />
        </Box>
      </ThemeProvider>
    ),
  ],
  args: {
    order: adminOrderDetailFixture,
    events: adminOrderHistoryFixture,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { name: /order #1042/i })).toBeInTheDocument()
  },
}
