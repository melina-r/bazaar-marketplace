import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { TrendPulse } from '@/app/components/dashboard/TrendPulse'
import { bazaarStitchNamedColors } from '@/app/design-tokens/bazaar-stitch'

const meta = {
  title: 'Bazaar/Dashboard/TrendPulse',
  component: TrendPulse,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '24vh', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof TrendPulse>

export default meta
type Story = StoryObj<typeof meta>

export const PrimaryAccent: Story = {
  args: {
    accent: bazaarStitchNamedColors.primary,
    spark: [0.35, 0.42, 0.4, 0.55, 0.48, 0.62],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByTestId('trend-pulse')).toBeInTheDocument()
  },
}

export const ErrorAccent: Story = {
  args: {
    accent: '#ba1a1a',
    spark: [0.62, 0.58, 0.55, 0.52, 0.48, 0.44],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByTestId('trend-pulse')).toBeInTheDocument()
  },
}

export const SparkDefaultWidths: Story = {
  name: 'Sin spark (anchos por defecto)',
  args: {
    accent: bazaarStitchNamedColors.primary,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByTestId('trend-pulse')).toBeInTheDocument()
  },
}
