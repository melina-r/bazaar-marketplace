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
      { label: 'LUN', value: 380 },
      { label: 'MAR', value: 540 },
      { label: 'MIÉ', value: 460 },
      { label: 'JUE', value: 700 },
      { label: 'VIE', value: 860 },
      { label: 'SÁB', value: 760 },
      { label: 'DOM', value: 940 },
    ],
    badgeText: '+12.4% vs prev.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/evolución de usuarios/i)).toBeInTheDocument()
    await expect(canvas.getByText(/datos simulados/i)).toBeInTheDocument()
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
      { label: 'LUN', value: 120 },
      { label: 'MAR', value: 200 },
      { label: 'MIÉ', value: 180 },
    ],
    badgeText: '+8% vs prev.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText(/LUN/i, {}, { timeout: 12_000 })).toBeInTheDocument()
  },
}

