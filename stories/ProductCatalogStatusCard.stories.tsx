import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { ProductCatalogStatusCard } from '@/app/components/product-detail'

const meta = {
  title: 'Bazaar/Product detail/Catalog status',
  component: ProductCatalogStatusCard,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', maxWidth: 360 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    stock: 12,
    sellerPublicationStatus: 'active',
    adminStatus: 'allowed',
    featured: false,
    editing: false,
    onAdminStateChange: fn(),
  },
} satisfies Meta<typeof ProductCatalogStatusCard>

export default meta
type Story = StoryObj<typeof meta>

export const VistaLectura: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/12 units/i)).toBeInTheDocument()
    await expect(canvas.getByText(/^active$/i)).toBeInTheDocument()
    await expect(canvas.getByText(/^allowed$/i)).toBeInTheDocument()
  },
}

export const SinStockPausado: Story = {
  args: { stock: 0, sellerPublicationStatus: 'paused', adminStatus: 'blocked' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/out of stock/i)).toBeInTheDocument()
    await expect(canvas.getByText(/^paused$/i)).toBeInTheDocument()
    await expect(canvas.getByText(/^blocked$/i)).toBeInTheDocument()
  },
}

export const EnEdicion: Story = {
  args: { editing: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const doc = within(canvasElement.ownerDocument.body)

    await expect(canvas.getByLabelText(/stock in units/i)).toBeInTheDocument()
    await userEvent.click(canvas.getByLabelText(/seller publication/i))
    await userEvent.click(await doc.findByRole('option', { name: /paused by seller/i }))
  },
}
