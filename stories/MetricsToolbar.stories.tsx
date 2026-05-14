import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'

import { MetricsToolbar } from '@/app/components/metricas/MetricsToolbar'
import { createAppTheme } from '@/app/theme'

const meta = {
  title: 'Bazaar/Métricas/MetricsToolbar',
  component: MetricsToolbar,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '30vh', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    period: '7d',
    onPeriodChange: fn(),
    onExportCsvClick: fn(),
  },
} satisfies Meta<typeof MetricsToolbar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /30 días/i }))
    await expect(args.onPeriodChange).toHaveBeenCalledWith('30d')
    await userEvent.click(canvas.getByRole('button', { name: /90 días/i }))
    await expect(args.onPeriodChange).toHaveBeenCalledWith('90d')
    await userEvent.click(canvas.getByRole('button', { name: /7 días/i }))
    await expect(args.onPeriodChange).toHaveBeenCalledWith('7d')
    await userEvent.click(canvas.getByRole('button', { name: /exportar csv/i }))
    await expect(args.onExportCsvClick).toHaveBeenCalled()
  },
}

/** Período sin `onPeriodChange`; sin `onExportCsvClick` no se muestra Exportar CSV. */
export const SinCallbacks: Story = {
  args: {
    onPeriodChange: undefined,
    onExportCsvClick: undefined,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /90 días/i }))
    expect(canvas.queryByRole('button', { name: /exportar csv/i })).not.toBeInTheDocument()
  },
}

/** Ramas `theme.palette.mode === dark` en estilos de período seleccionado. */
export const ModoOscuro: Story = {
  parameters: { themeControllerProvider: false },
  decorators: [
    (Story) => (
      <ThemeProvider theme={createAppTheme('slate-dark')}>
        <CssBaseline />
        <Box sx={{ bgcolor: 'background.default', minHeight: '30vh', p: 2 }}>
          <Story />
        </Box>
      </ThemeProvider>
    ),
  ],
  args: {
    period: '30d',
    onPeriodChange: fn(),
    onExportCsvClick: fn(),
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /7 días/i }))
    await expect(args.onPeriodChange).toHaveBeenCalledWith('7d')
    await userEvent.click(canvas.getByRole('button', { name: /90 días/i }))
    await userEvent.click(canvas.getByRole('button', { name: /30 días/i }))
  },
}

