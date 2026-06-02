import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { RankingProductTile } from '@/app/components/metricas/RankingProductTile'

const meta = {
  title: 'Bazaar/Métricas/RankingProductTile',
  component: RankingProductTile,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof RankingProductTile>

export default meta
type Story = StoryObj<typeof meta>

export const SinImagen: Story = {
  args: {
    rank: 3,
    name: 'Curated product without photo yet',
    viewsLabel: '88 sales',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/curated product/i)).toBeInTheDocument()
  },
}

export const ConImagen: Story = {
  args: {
    rank: 1,
    name: 'Showcase with image',
    viewsLabel: '120 sales',
    imageSrc: 'https://images.unsplash.com/photo-1523413651479-597eb2da0ad6?auto=format&fit=crop&w=320&q=60',
  },
  play: async ({ canvasElement }) => {
    const img = canvasElement.querySelector('img')
    await expect(img).not.toBeNull()
    await expect(img?.getAttribute('src') ?? '').toMatch(/unsplash/)
  },
}
