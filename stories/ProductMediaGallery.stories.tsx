import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { ProductMediaGallery } from '@/app/components/product-detail'

const demoImages = [
  { id: 'i1', src: 'https://picsum.photos/seed/tote-main/1200/900', alt: 'Vista frontal' },
  { id: 'i2', src: 'https://picsum.photos/seed/tote-zoom/800/1200', alt: 'Detalle vertical' },
  { id: 'i3', src: 'https://picsum.photos/seed/tote-wide/1600/600', alt: 'Vista panorámica' },
] as const

const meta = {
  title: 'Bazaar/Product detail/Media gallery',
  component: ProductMediaGallery,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', p: { xs: 2, sm: 3 }, maxWidth: 720 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    images: [...demoImages],
  },
} satisfies Meta<typeof ProductMediaGallery>

export default meta
type Story = StoryObj<typeof meta>

export const Carrusel: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('img', { name: /vista frontal/i })).toBeInTheDocument()
    await expect(canvas.getByText('1 / 3')).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /imagen siguiente/i }))
    await expect(canvas.getByText('2 / 3')).toBeInTheDocument()
    await expect(canvas.getByRole('img', { name: /detalle vertical/i })).toBeInTheDocument()
  },
}

export const SinImagenes: Story = {
  args: { images: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/no tiene imágenes/i)).toBeInTheDocument()
  },
}

export const UnaSolaImagen: Story = {
  args: { images: [demoImages[0]] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByRole('button', { name: /imagen siguiente/i })).not.toBeInTheDocument()
    await expect(canvas.queryByRole('tablist')).not.toBeInTheDocument()
  },
}
