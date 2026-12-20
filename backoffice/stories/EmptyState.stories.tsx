import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, within } from 'storybook/test'

import FilterAltOffRounded from '@mui/icons-material/FilterAltOffRounded'
import Inventory2Rounded from '@mui/icons-material/Inventory2Rounded'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'

import { EmptyState } from '@/app/components/EmptyState'

const meta = {
  title: 'Bazaar/Shell/EmptyState',
  component: EmptyState,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', p: 3 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof EmptyState>

export default meta
type Story = StoryObj<typeof meta>

export const Vacio: Story = {
  args: {
    icon: <Inventory2Rounded />,
    title: 'No products to display.',
    description: 'When there is data to show, it will appear here.',
    accent: 'primary',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { name: /no products to display/i })).toBeInTheDocument()
  },
}

export const ConFiltroYAccion: Story = {
  args: {
    icon: <FilterAltOffRounded />,
    title: 'No products match this filter.',
    description: 'Try adjusting or clearing the filters to see more results.',
  },
  render: (args) => {
    let cleared = false
    return (
      <EmptyState
        {...args}
        action={
          <Button
            variant="outlined"
            color="primary"
            onClick={() => {
              cleared = true
              void cleared
            }}
          >
            Clear filters
          </Button>
        }
      />
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole('button', { name: /clear filters/i })
    await userEvent.click(button)
    await expect(button).toBeInTheDocument()
  },
}

export const SinIcono: Story = {
  args: {
    title: 'Nothing here yet.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { name: /nothing here yet/i })).toBeInTheDocument()
  },
}
