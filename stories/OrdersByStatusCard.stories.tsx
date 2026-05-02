import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'

import { OrdersByStatusCard } from '@/app/components/metricas/OrdersByStatusCard'
import { createAppTheme } from '@/app/theme'

const meta = {
  title: 'Bazaar/Métricas/OrdersByStatusCard',
  component: OrdersByStatusCard,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '40vh', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof OrdersByStatusCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    totalValue: 842,
    slices: [
      { label: 'Completadas', percent: 70 },
      { label: 'En Proceso', percent: 20 },
      { label: 'Canceladas', percent: 10 },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('842')).toBeInTheDocument()
    await expect(canvas.getByText(/completadas/i)).toBeInTheDocument()
  },
}

export const TotalCero: Story = {
  args: {
    totalValue: 0,
    slices: [
      { label: 'A', percent: 50 },
      { label: 'B', percent: 50 },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('0')).toBeInTheDocument()
  },
}

export const UnSoloSlice: Story = {
  args: {
    totalValue: 100,
    slices: [{ label: 'Solo estado', percent: 100 }],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/solo estado/i)).toBeInTheDocument()
  },
}

export const PorcentajesEnCero: Story = {
  args: {
    totalValue: 50,
    slices: [
      { label: 'X', percent: 0 },
      { label: 'Y', percent: 0 },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('50')).toBeInTheDocument()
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
    totalValue: 200,
    slices: [
      { label: 'Listas', percent: 60 },
      { label: 'Pendientes', percent: 40 },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('200')).toBeInTheDocument()
  },
}

