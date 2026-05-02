import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { ProductsRankingCard } from '@/app/components/metricas/ProductsRankingCard'

const meta = {
  title: 'Bazaar/Métricas/ProductsRankingCard',
  component: ProductsRankingCard,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '40vh', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    onViewFullReportClick: fn(),
    items: [
      {
        rank: 1,
        name: "Vaso Orgánico 'Pam…",
        viewsLabel: '152 vtas.',
        imageSrc: 'https://images.unsplash.com/photo-1523413651479-597eb2da0ad6?auto=format&fit=crop&w=640&q=60',
      },
      {
        rank: 2,
        name: 'Lámpara Cúpula Ám…',
        viewsLabel: '128 vtas.',
        imageSrc: 'https://images.unsplash.com/photo-1505691723518-36a5ac3b2a4a?auto=format&fit=crop&w=640&q=60',
      },
      {
        rank: 3,
        name: "Silla Escultural 'Nór…",
        viewsLabel: '94 vtas.',
        imageSrc: 'https://images.unsplash.com/photo-1549497538-303791108f95?auto=format&fit=crop&w=640&q=60',
      },
      {
        rank: 4,
        name: 'Set Escritorio Curator',
        viewsLabel: '81 vtas.',
        imageSrc: 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=640&q=60',
      },
      {
        rank: 5,
        name: 'Bitácora Cuero Crudo',
        viewsLabel: '67 vtas.',
        imageSrc: 'https://images.unsplash.com/photo-1526481280695-3c687fd643ed?auto=format&fit=crop&w=640&q=60',
      },
    ],
  },
} satisfies Meta<typeof ProductsRankingCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /ver reporte completo/i }))
    await expect(args.onViewFullReportClick).toHaveBeenCalled()
  },
}

/** Un ítem sin `imageSrc` ejercita la rama del placeholder en `RankingProductTile`. */
export const ConItemSinImagen: Story = {
  args: {
    items: [
      {
        rank: 1,
        name: 'Producto solo texto',
        viewsLabel: '42 vtas.',
      },
      {
        rank: 2,
        name: 'Con foto',
        viewsLabel: '30 vtas.',
        imageSrc: 'https://images.unsplash.com/photo-1523413651479-597eb2da0ad6?auto=format&fit=crop&w=320&q=60',
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/producto solo texto/i)).toBeInTheDocument()
  },
}

export const SinHandlerReporte: Story = {
  args: {
    onViewFullReportClick: undefined,
    items: [
      {
        rank: 1,
        name: 'Solo mock',
        viewsLabel: '10 vtas.',
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /ver reporte completo/i }))
  },
}

