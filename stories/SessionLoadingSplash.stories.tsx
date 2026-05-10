import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { SessionLoadingSplash } from '@/app/components/auth/SessionLoadingSplash'

const meta = {
  title: 'Bazaar/Auth/Session loading (Lottie)',
  component: SessionLoadingSplash,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof SessionLoadingSplash>

export default meta
type Story = StoryObj<typeof meta>

export const PantallaCompleta: Story = {
  args: { variant: 'fullscreen' },
  decorators: [
    (Story) => (
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('status', { name: /cargando sesión/i })).toBeInTheDocument()
  },
}

export const PanelDetalle: Story = {
  args: { variant: 'panel' },
  decorators: [
    (Story) => (
      <Box sx={{ display: 'flex', minHeight: '80vh', bgcolor: 'background.default' }}>
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('status', { name: /cargando detalle del producto/i })).toBeInTheDocument()
  },
}

export const OverlayEnTarjeta: Story = {
  args: { variant: 'overlay' },
  decorators: [
    (Story) => (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default',
          p: 2,
        }}
      >
        <Box
          sx={{
            position: 'relative',
            height: 420,
            width: '100%',
            maxWidth: 400,
            borderRadius: 2,
            overflow: 'hidden',
            border: (t) => `1px solid ${t.palette.divider}`,
            bgcolor: 'background.paper',
          }}
        >
          <Story />
        </Box>
      </Box>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('status', { name: /verificando acceso/i })).toBeInTheDocument()
  },
}
