import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'

import { defaultNotificationItems } from '@/app/components/notifications-types'
import { NotificationsPanel } from '@/app/components/NotificationsPanel'

const meta = {
  title: 'Bazaar/NotificationsPanel',
  component: NotificationsPanel,
  parameters: { layout: 'centered' },
  decorators: [
    (Story) => (
      <Stack sx={{ p: 2, width: '100%', maxWidth: 420 }}>
        <Paper elevation={0} sx={{ borderRadius: 2.5, overflow: 'hidden', border: 1, borderColor: 'divider' }}>
          <Story />
        </Paper>
      </Stack>
    ),
  ],
  args: {
    titleId: 'notifications-panel-title',
    items: defaultNotificationItems,
    onMarkAllRead: fn(),
    onViewAll: fn(),
    onItemClick: fn(),
  },
} satisfies Meta<typeof NotificationsPanel>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { name: /^notificaciones$/i })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /marcar todas como leídas/i }))
    await expect(args.onMarkAllRead).toHaveBeenCalled()
    await userEvent.click(canvas.getByRole('button', { name: /ventas/i }))
    await expect(args.onItemClick).toHaveBeenCalledWith('2')
  },
}

export const Vacio: Story = {
  args: { items: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/no hay notificaciones nuevas/i)).toBeInTheDocument()
  },
}
