import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { UnsavedChangesBar } from '@/app/components/product-detail'

const meta = {
  title: 'Bazaar/Product detail/Unsaved changes bar',
  component: UnsavedChangesBar,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '60vh', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    open: true,
    saving: false,
    onDiscard: fn(),
    onSave: fn(),
  },
} satisfies Meta<typeof UnsavedChangesBar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('region', { name: /cambios sin guardar/i })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /descartar/i }))
    await expect(args.onDiscard).toHaveBeenCalled()
    await userEvent.click(canvas.getByRole('button', { name: /guardar cambios/i }))
    await expect(args.onSave).toHaveBeenCalled()
  },
}

export const Cerrado: Story = {
  args: { open: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByRole('region', { name: /cambios sin guardar/i })).not.toBeInTheDocument()
  },
}

