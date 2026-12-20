import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { EntityAvatar } from '@/app/components/EntityAvatar'

const meta = {
  title: 'Bazaar/EntityAvatar',
  component: EntityAvatar,
  parameters: {
    layout: 'padded',
  },
  args: {
    name: 'Laura Mitre',
    dotColor: '#000',
  },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', p: 2, display: 'inline-flex' }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof EntityAvatar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('LM')).toBeInTheDocument()
  },
}

export const ConImagen: Story = {
  args: {
    src: 'https://picsum.photos/seed/bazaar/200/200',
  },
}

export const UnaSolaPalabra: Story = {
  args: { name: 'Ana' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('AN')).toBeInTheDocument()
  },
}

export const NombreVacio: Story = {
  args: { name: '   ' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('?')).toBeInTheDocument()
  },
}

