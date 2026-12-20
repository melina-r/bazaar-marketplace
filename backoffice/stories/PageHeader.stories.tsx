import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import AddRounded from '@mui/icons-material/AddRounded'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'

import { PageHeader } from '@/app/components/PageHeader'

const meta = {
  title: 'Bazaar/Shell/PageHeader',
  component: PageHeader,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', p: 3 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Completo: Story = {
  args: {
    eyebrow: 'Order management',
    title: 'Orders',
    subtitle: 'Review and track every order placed across the marketplace.',
    actions: (
      <Button variant="contained" startIcon={<AddRounded />}>
        New action
      </Button>
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { name: /orders/i })).toBeInTheDocument()
    await expect(canvas.getByText(/order management/i)).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /new action/i })).toBeInTheDocument()
  },
}

export const SoloTitulo: Story = {
  args: {
    title: 'Settings',
    titleComponent: 'h1',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { name: /settings/i })).toBeInTheDocument()
  },
}
