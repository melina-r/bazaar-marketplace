import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { ProductPricingCard } from '@/app/components/product-detail'

const meta = {
  title: 'Bazaar/Product detail/Pricing card',
  component: ProductPricingCard,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', p: { xs: 2, sm: 3 }, minHeight: '40vh', maxWidth: 520 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    priceArs: 14500,
    unitCostArs: 6200,
    onChange: fn(),
  },
} satisfies Meta<typeof ProductPricingCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { level: 2, name: /precio general/i })).toBeInTheDocument()
    await userEvent.type(canvas.getByLabelText(/precio de venta/i), '{selectall}15000')
    await expect(args.onChange).toHaveBeenCalled()
  },
}

export const SinCosto: Story = {
  args: { unitCostArs: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/margen de ganancia/i)).toHaveTextContent('—')
  },
}

export const SoloLectura: Story = {
  args: { editable: false, onChange: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByLabelText(/precio de venta/i)).toBeDisabled()
    await expect(args.onChange).not.toHaveBeenCalled()
  },
}

