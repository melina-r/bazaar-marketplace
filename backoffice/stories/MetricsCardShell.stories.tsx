import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CssBaseline from '@mui/material/CssBaseline'
import Typography from '@mui/material/Typography'
import { ThemeProvider } from '@mui/material/styles'

import { MetricsCardShell } from '@/app/components/metricas/MetricsCardShell'
import { createAppTheme } from '@/app/theme'

const meta = {
  title: 'Bazaar/Métricas/MetricsCardShell',
  component: MetricsCardShell,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '32vh', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof MetricsCardShell>

export default meta
type Story = StoryObj<typeof meta>

export const ConSubtitulo: Story = {
  args: {
    title: 'Título de tarjeta',
    subtitle: 'Subtítulo opcional visible',
    children: <Typography variant="body2">Contenido</Typography>,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/subtítulo opcional/i)).toBeInTheDocument()
  },
}

export const SinSubtitulo: Story = {
  args: {
    title: 'Solo título',
    children: <Typography variant="body2">Sin subtítulo en el shell.</Typography>,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/solo título/i)).toBeInTheDocument()
  },
}

export const ConAccion: Story = {
  args: {
    title: 'Con acción',
    subtitle: 'Slot derecho',
    children: <Typography variant="body2">Contenido</Typography>,
    action: (
      <Button size="small" variant="outlined" sx={{ borderRadius: 999 }}>
        Acción
      </Button>
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: /^acción$/i })).toBeInTheDocument()
  },
}

export const ModoOscuro: Story = {
  parameters: { themeControllerProvider: false },
  decorators: [
    (Story) => (
      <ThemeProvider theme={createAppTheme('slate-dark')}>
        <CssBaseline />
        <Box sx={{ bgcolor: 'background.default', minHeight: '32vh', p: 2 }}>
          <Story />
        </Box>
      </ThemeProvider>
    ),
  ],
  args: {
    title: 'Tarjeta en tema oscuro',
    subtitle: 'Ejercita ramas `palette.mode === dark` del shell',
    children: <Typography variant="body2">Contenido</Typography>,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/tema oscuro/i)).toBeInTheDocument()
  },
}
