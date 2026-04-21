import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import { StatusChip } from '@/app/components/StatusChip'

const meta = {
  title: 'Bazaar/StatusChip',
  component: StatusChip,
  parameters: {
    layout: 'padded',
  },
} satisfies Meta<typeof StatusChip>

export default meta
type Story = StoryObj<typeof meta>

export const Activo: Story = {
  args: {
    blocked: false,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/activo/i)).toBeInTheDocument()
  },
}

export const Bloqueado: Story = {
  args: {
    blocked: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/bloqueado/i)).toBeInTheDocument()
  },
}

