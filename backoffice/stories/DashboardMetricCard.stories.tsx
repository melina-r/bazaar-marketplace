import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import GroupRounded from '@mui/icons-material/GroupRounded'
import Inventory2Rounded from '@mui/icons-material/Inventory2Rounded'
import ReceiptLongRounded from '@mui/icons-material/ReceiptLongRounded'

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
    title: 'Total users',
    value: '1,240',
    supportingText: '+ 12% this month',
    delta: { value: '+12%', direction: 'up' },
  },
}

export const Attention: Story = {
  args: {
    title: 'Moderation alerts',
    value: '12',
    supportingText: 'Action required',
    tone: 'attention',
    delta: { value: '12', direction: 'up', label: 'pending' },
  },
}

export const SoloEtiquetaDelta: Story = {
  args: {
    title: 'Minimal metric',
    value: '42',
    delta: { value: '+2', direction: 'up', label: 'vs. yesterday' },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/vs\. yesterday/i)).toBeInTheDocument()
  },
}

export const ModoOscuro: Story = {
  args: {
    title: 'Uptick',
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
          title="Uptick"
          value="900"
          supportingText="Week"
          delta={{ value: '+4%', direction: 'up' }}
        />
      </Box>
      <Box sx={{ width: 260 }}>
        <DashboardMetricCard title="Downtick" value="12" supportingText="Today" delta={{ value: '-3%', direction: 'down' }} />
      </Box>
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('900')).toBeInTheDocument()
    await expect(canvas.getByText('-3%')).toBeInTheDocument()
  },
}

export const ConIconoYAcentos: Story = {
  args: { title: 'Total users', value: '1,240' },
  render: () => (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <DashboardMetricCard
          title="Total users"
          value="1,240"
          supportingText="Profiles"
          icon={<GroupRounded />}
          accent="primary"
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <DashboardMetricCard
          title="Total products"
          value="5,430"
          supportingText="Catalog"
          icon={<Inventory2Rounded />}
          accent="tertiary"
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <DashboardMetricCard
          title="Total orders"
          value="87"
          supportingText="Orders"
          icon={<ReceiptLongRounded />}
          accent="info"
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <DashboardMetricCard title="Revenue" value="$ 1.2M" icon={<ReceiptLongRounded />} accent="secondary" />
      </Grid>
    </Grid>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('5,430')).toBeInTheDocument()
    await expect(canvas.getByText('$ 1.2M')).toBeInTheDocument()
  },
}

export const RowExample: Story = {
  args: {
    title: 'Total users',
    value: '1,240',
  },
  render: () => (
    <Stack spacing={2}>
      <Typography variant="h6" sx={{ fontWeight: 900 }}>
        Metrics (example)
      </Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardMetricCard
            title="Total users"
            value="1,240"
            supportingText="+ 12% this month"
            delta={{ value: '+12%', direction: 'up' }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardMetricCard
            title="Recent orders"
            value="85"
            supportingText="Today"
            delta={{ value: 'Traffic spike', direction: 'down' }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardMetricCard title="Active products" value="5,430" supportingText="Healthy stock" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardMetricCard title="Moderation alerts" value="12" supportingText="Action required" tone="attention" />
        </Grid>
      </Grid>
    </Stack>
  ),
}
