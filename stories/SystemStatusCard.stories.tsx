import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import { SystemStatusCard } from '@/app/components/dashboard/SystemStatusCard'

const meta = {
  title: 'Bazaar/Dashboard/SystemStatusCard',
  component: SystemStatusCard,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '40vh', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof SystemStatusCard>

export default meta
type Story = StoryObj<typeof meta>

export const Ok: Story = {
  args: {
    title: 'Estado del Sistema',
    description: 'Todos los servicios están operando con normalidad en Buenos Aires.',
    metricLabel: 'Latencia',
    metricValue: '24ms',
    severity: 'ok',
  },
}

export const Attention: Story = {
  args: {
    title: 'Estado del Sistema',
    description: 'Detectamos degradación en algunos servicios. Revisá el gateway.',
    metricLabel: 'Latencia',
    metricValue: '450ms',
    severity: 'attention',
  },
}

export const WithContext: Story = {
  args: {
    title: 'Estado del Sistema',
    description: 'Todos los servicios están operando con normalidad en Buenos Aires.',
    metricLabel: 'Latencia',
    metricValue: '24ms',
    severity: 'ok',
  },
  render: () => (
    <Stack spacing={2}>
      <Typography variant="h6" sx={{ fontWeight: 900 }}>
        Sistema
      </Typography>
      <SystemStatusCard
        title="Estado del Sistema"
        description="Todos los servicios están operando con normalidad en Buenos Aires."
        metricLabel="Latencia"
        metricValue="24ms"
        severity="ok"
      />
    </Stack>
  ),
}

