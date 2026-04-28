import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { ProductMediaGallery } from '@/app/components/product-detail'

const demoImages = [
  { id: 'i1', src: 'https://picsum.photos/seed/tote-main/1200/900', alt: 'Bolso terracota — principal' },
  { id: 'i2', src: 'https://picsum.photos/seed/tote-zoom/1200/900', alt: 'Bolso terracota — detalle' },
] as const

const meta = {
  title: 'Bazaar/Product detail/Media gallery',
  component: ProductMediaGallery,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', p: { xs: 2, sm: 3 }, minHeight: '50vh' }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    images: [...demoImages],
    onSelectFiles: fn(),
  },
} satisfies Meta<typeof ProductMediaGallery>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('img', { name: /principal/i })).toBeInTheDocument()
    const file = new File(['demo'], 'foto.png', { type: 'image/png' })
    const input = canvas.getByRole('group', { name: /subir foto/i }).querySelector('input[type="file"]') as HTMLInputElement
    await userEvent.upload(input, file)
    await expect(args.onSelectFiles).toHaveBeenCalled()
    await expect(await canvas.findByRole('img', { name: /previsualización de foto subida/i })).toBeInTheDocument()
  },
}

export const SinImagenes: Story = {
  args: { images: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/sin imagen principal/i)).toBeInTheDocument()
    await expect(canvas.getByText(/sin imagen secundaria/i)).toBeInTheDocument()
  },
}

export const SoloLectura: Story = {
  args: { editable: false, onSelectFiles: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const upload = canvas.getByRole('button', { name: /subir foto/i })
    await expect(upload).toBeDisabled()
    await expect(args.onSelectFiles).not.toHaveBeenCalled()
  },
}

export const DosFotos: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const files = [
      new File(['a'], 'a.png', { type: 'image/png' }),
      new File(['b'], 'b.png', { type: 'image/png' }),
    ]
    const input = canvas.getByRole('group', { name: /subir foto/i }).querySelector('input[type="file"]') as HTMLInputElement
    await userEvent.upload(input, files)
    await expect(args.onSelectFiles).toHaveBeenCalled()
    await expect(canvas.getByText(/2 fotos/i)).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /cambiar foto/i })).toBeInTheDocument()
  },
}

