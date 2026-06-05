import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'

import { MetricsCardSkeleton } from '@/app/components/metricas/MetricsCardSkeleton'
import { MetricsErrorCard } from '@/app/components/metricas/MetricsErrorCard'
import { createAppTheme } from '@/app/theme'

const meta = {
  title: 'Bazaar/Métricas/EstadosDeCarga',
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '32vh', p: 2, maxWidth: 520 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Skeleton: Story = {
  render: () => <MetricsCardSkeleton ariaLabel="Cargando evolución de usuarios" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByLabelText(/cargando evoluci/i)).toBeInTheDocument()
  },
}

export const ErrorConReintento: Story = {
  render: () => {
    const onRetry = fn()
    return <MetricsErrorCard message="No pudimos cargar las métricas." onRetry={onRetry} />
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('alert')).toHaveTextContent(/no pudimos cargar/i)
    await userEvent.click(canvas.getByRole('button', { name: /retry|reintentar/i }))
  },
}

export const ErrorSinReintento: Story = {
  render: () => <MetricsErrorCard message="Error sin acción de reintento." />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('alert')).toBeInTheDocument()
    await expect(canvas.queryByRole('button', { name: /retry|reintentar/i })).not.toBeInTheDocument()
  },
}

export const SkeletonOscuro: Story = {
  parameters: { themeControllerProvider: false },
  render: () => (
    <ThemeProvider theme={createAppTheme('slate-dark')}>
      <CssBaseline />
      <Box sx={{ bgcolor: 'background.default', p: 2, maxWidth: 520 }}>
        <MetricsCardSkeleton ariaLabel="Cargando" />
        <Box sx={{ height: 16 }} />
        <MetricsErrorCard message="Error en tema oscuro." onRetry={fn()} retrying />
      </Box>
    </ThemeProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('alert')).toHaveTextContent(/tema oscuro/i)
    await expect(canvas.getByRole('button', { name: /retry|reintentar/i })).toBeDisabled()
  },
}
