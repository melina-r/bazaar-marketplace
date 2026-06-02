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
      <Box sx={{ bgcolor: 'background.default', p: { xs: 2, sm: 3 }, minHeight: '40vh', maxWidth: 1200, mx: 'auto' }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    productName: 'Artisan Terracotta Tote',
    description:
      'Bolso de lino teñido en tonos tierra, con asas reforzadas y forro interior de algodón. Ideal para uso diario.',
    categoryKey: 'fashion',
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
    await expect(canvas.getByText(/inventory · detail/i)).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /back to products/i }))
    await expect(args.onBack).toHaveBeenCalled()
    await userEvent.click(canvas.getByRole('button', { name: /edit product/i }))
    await expect(args.onToggleEditing).toHaveBeenCalled()
  },
}

export const EnEdicion: Story = {
  args: { editing: true, onDescriptionChange: fn() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: /cancel editing/i })).toBeInTheDocument()
    await expect(canvas.getByLabelText(/product description/i)).toBeInTheDocument()
  },
}

export const SinDescripcion: Story = {
  args: { description: '   ' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/no description/i)).toBeInTheDocument()
  },
}
