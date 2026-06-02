import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { ProductStoryCard } from '@/app/components/product-detail'

const meta = {
  title: 'Bazaar/Product detail/Story card',
  component: ProductStoryCard,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', p: { xs: 2, sm: 3 }, minHeight: '50vh', maxWidth: 720 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    curatedDescription:
      'Inspirado en los tonos tierra de los Valles Calchaquíes, este tote combina la resistencia del lienzo de algodón con un tejido artesanal único.',
    editable: true,
    onChange: fn(),
  },
} satisfies Meta<typeof ProductStoryCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { level: 2, name: /^descripción$/i })).toBeInTheDocument()
    await userEvent.type(canvas.getByLabelText(/descripción del producto/i), ' Más detalle.')
    await expect(args.onChange).toHaveBeenCalled()
  },
}

export const SoloLectura: Story = {
  args: { editable: false, onChange: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/inspirado en los tonos tierra/i)).toBeInTheDocument()
    await expect(canvas.queryByLabelText(/descripción del producto/i)).not.toBeInTheDocument()
    await expect(args.onChange).not.toHaveBeenCalled()
  },
}
