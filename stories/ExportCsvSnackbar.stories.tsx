import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useState } from 'react'

import { ExportCsvSnackbar } from '@/app/components/metricas/ExportCsvSnackbar'

const meta = {
  title: 'Bazaar/Métricas/ExportCsvSnackbar',
  component: ExportCsvSnackbar,
  parameters: { layout: 'fullscreen' },
  args: {
    onClose: fn(),
  },
} satisfies Meta<typeof ExportCsvSnackbar>

export default meta
type Story = StoryObj<typeof meta>

export const SinOnClose: Story = {
  args: {
    open: true,
    onClose: undefined,
  },
  render: (args) => (
    <Box sx={{ bgcolor: 'background.default', minHeight: '40vh', p: 3 }}>
      <ExportCsvSnackbar {...args} />
    </Box>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /^cerrar$/i }))
  },
}

export const Demo: Story = {
  args: {
    open: true,
  },
  render: (args) => {
    const [open, setOpen] = useState(args.open)
    return (
      <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', p: 3 }}>
        <Stack spacing={2} sx={{ maxWidth: 520 }}>
          <Typography variant="h6" sx={{ fontWeight: 900 }}>
            Export CSV
          </Typography>
          <Button
            variant="contained"
            onClick={() => setOpen(true)}
            sx={{ alignSelf: 'flex-start', borderRadius: 999, px: 2.5 }}
          >
            Mostrar snackbar
          </Button>
        </Stack>
        <ExportCsvSnackbar
          {...args}
          open={open}
          onClose={() => {
            setOpen(false)
            args.onClose?.()
          }}
        />
      </Box>
    )
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /mostrar snackbar/i }))
    await expect(canvas.getByRole('status')).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /^cerrar$/i }))
    await expect(args.onClose).toHaveBeenCalled()
    await userEvent.click(canvas.getByRole('button', { name: /mostrar snackbar/i }))
    await expect(canvas.getByRole('status')).toBeInTheDocument()
    // Click fuera del contenido del snackbar → rama `reason === 'clickaway'` en `onClose`.
    await userEvent.click(canvas.getByRole('heading', { name: /^export csv$/i }))
  },
}

