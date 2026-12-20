import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'

import { UsersEvolutionCard } from '@/app/components/metricas/UsersEvolutionCard'
import { createAppTheme } from '@/app/theme'

const meta = {
  title: 'Bazaar/Métricas/UsersEvolutionCard',
  component: UsersEvolutionCard,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '40vh', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof UsersEvolutionCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    points: [
      { label: 'LUN', value: 380, dayKey: '2025-05-05' },
      { label: 'MAR', value: 540, dayKey: '2025-05-06' },
      { label: 'MIÉ', value: 460, dayKey: '2025-05-07' },
      { label: 'JUE', value: 700, dayKey: '2025-05-08' },
      { label: 'VIE', value: 860, dayKey: '2025-05-09' },
      { label: 'SÁB', value: 760, dayKey: '2025-05-10' },
      { label: 'DOM', value: 940, dayKey: '2025-05-11' },
    ],
    badgeText: '+12.4% vs prev.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/user growth/i)).toBeInTheDocument()
    await expect(canvas.getByText(/mock data/i)).toBeInTheDocument()
  },
}

export const ModoOscuro: Story = {
  parameters: { themeControllerProvider: false },
  decorators: [
    (Story) => (
      <ThemeProvider theme={createAppTheme('slate-dark')}>
        <CssBaseline />
        <Box sx={{ bgcolor: 'background.default', minHeight: '40vh', p: 2 }}>
          <Story />
        </Box>
      </ThemeProvider>
    ),
  ],
  args: {
    points: [
      { label: 'LUN', value: 120, dayKey: '2025-05-05' },
      { label: 'MAR', value: 200, dayKey: '2025-05-06' },
      { label: 'MIÉ', value: 180, dayKey: '2025-05-07' },
    ],
    badgeText: '+8% vs prev.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText(/LUN/i, {}, { timeout: 12_000 })).toBeInTheDocument()
  },
}

