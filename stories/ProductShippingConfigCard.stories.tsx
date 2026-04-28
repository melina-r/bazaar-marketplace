import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { ProductShippingConfigCard } from '@/app/components/product-detail'

const meta = {
  title: 'Bazaar/Product detail/Shipping config',
  component: ProductShippingConfigCard,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', p: { xs: 2, sm: 3 }, minHeight: '40vh', maxWidth: 520 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    freeShipping: true,
    showroomPickup: false,
    onChange: fn(),
  },
} satisfies Meta<typeof ProductShippingConfigCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { level: 2, name: /configuración de envío/i })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('checkbox', { name: /retiro en showroom/i }))
    await expect(args.onChange).toHaveBeenCalled()
  },
}

export const SoloLectura: Story = {
  args: { editable: false, onChange: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const pickup = canvas.getByRole('checkbox', { name: /retiro en showroom/i })
    await expect(pickup).toBeDisabled()
    await expect(args.onChange).not.toHaveBeenCalled()
  },
}

