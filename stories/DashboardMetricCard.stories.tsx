import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'
import CssBaseline from '@mui/material/CssBaseline'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { ThemeProvider } from '@mui/material/styles'

import { DashboardMetricCard } from '@/app/components/dashboard/DashboardMetricCard'
import { createAppTheme } from '@/app/theme'

const meta = {
  title: 'Bazaar/Dashboard/DashboardMetricCard',
  component: DashboardMetricCard,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '40vh', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof DashboardMetricCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    title: 'Usuarios totales',
    value: '1,240',
    supportingText: '+ 12% este mes',
    delta: { value: '+12%', direction: 'up' },
  },
}

export const Attention: Story = {
  args: {
    title: 'Alertas de moderación',
    value: '12',
    supportingText: 'Acción requerida',
    tone: 'attention',
    delta: { value: '12', direction: 'up', label: 'pendientes' },
  },
}

export const SoloEtiquetaDelta: Story = {
  args: {
    title: 'Métrica mínima',
    value: '42',
    delta: { value: '+2', direction: 'up', label: 'vs. ayer' },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/vs\. ayer/i)).toBeInTheDocument()
  },
}

export const ModoOscuro: Story = {
  args: {
    title: 'Subida',
    value: '900',
  },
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
  render: () => (
    <Stack spacing={2} direction="row" flexWrap="wrap" useFlexGap>
      <Box sx={{ width: 260 }}>
        <DashboardMetricCard
          title="Subida"
          value="900"
          supportingText="Semana"
          delta={{ value: '+4%', direction: 'up' }}
        />
      </Box>
      <Box sx={{ width: 260 }}>
        <DashboardMetricCard title="Bajada" value="12" supportingText="Hoy" delta={{ value: '-3%', direction: 'down' }} />
      </Box>
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('900')).toBeInTheDocument()
    await expect(canvas.getByText('-3%')).toBeInTheDocument()
  },
}

export const RowExample: Story = {
  args: {
    title: 'Usuarios totales',
    value: '1,240',
  },
  render: () => (
    <Stack spacing={2}>
      <Typography variant="h6" sx={{ fontWeight: 900 }}>
        Métricas (ejemplo)
      </Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardMetricCard
            title="Usuarios totales"
            value="1,240"
            supportingText="+ 12% este mes"
            delta={{ value: '+12%', direction: 'up' }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardMetricCard
            title="Órdenes recientes"
            value="85"
            supportingText="Hoy"
            delta={{ value: 'Pico de tráfico', direction: 'down' }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardMetricCard title="Productos activos" value="5,430" supportingText="Stock saludable" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardMetricCard title="Alertas de moderación" value="12" supportingText="Acción requerida" tone="attention" />
        </Grid>
      </Grid>
    </Stack>
  ),
}

