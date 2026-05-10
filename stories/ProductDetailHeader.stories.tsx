import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { ProductDetailHeader } from '@/app/components/product-detail'

const meta = {
  title: 'Bazaar/Product detail/Header',
  component: ProductDetailHeader,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', p: { xs: 2, sm: 3 }, minHeight: '40vh' }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    productName: 'Artisan Terracotta Tote',
    stock: 12,
    sellerPublicationStatus: 'active',
    featured: true,
    adminStatus: 'allowed',
    createdAt: '2026-05-10T05:55:06.796190',
    updatedAt: '2026-05-10T05:56:59.146016',
    editing: false,
    onBack: fn(),
    onToggleEditing: fn(),
  },
} satisfies Meta<typeof ProductDetailHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { level: 1, name: /artisan terracotta tote/i })).toBeInTheDocument()
    await expect(canvas.getByText(/stock:\s*12/i)).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /volver a productos/i }))
    await expect(args.onBack).toHaveBeenCalled()
    await userEvent.click(canvas.getByRole('button', { name: /editar campos/i }))
    await expect(args.onToggleEditing).toHaveBeenCalled()
  },
}

export const EnEdicion: Story = {
  args: { editing: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: /salir de edición/i })).toBeInTheDocument()
  },
}

export const SinDestacadoSinStock: Story = {
  args: { featured: false, stock: 0, sellerPublicationStatus: 'paused' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/sin stock/i)).toBeInTheDocument()
    await expect(canvas.queryByText(/destacado/i)).not.toBeInTheDocument()
  },
}

export const PausadoConStock: Story = {
  args: { stock: 59, sellerPublicationStatus: 'paused' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/stock:\s*59/i)).toBeInTheDocument()
    await expect(canvas.getByText(/publicación:\s*pausada/i)).toBeInTheDocument()
  },
}
