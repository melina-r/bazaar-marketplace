import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import { useTheme } from '@mui/material/styles'

import { defaultNotificationItems } from '@/app/components/notifications-types'
import type { NotificationsMenuProps } from '@/app/components/NotificationsMenu'
import { NotificationsMenu } from '@/app/components/NotificationsMenu'

function NotificationsMenuDemo(props: Partial<NotificationsMenuProps>) {
  const theme = useTheme()
  return (
    <NotificationsMenu
      badgeBorderColor={theme.palette.background.default}
      namedColors={theme.stitch.namedColors}
      {...props}
    />
  )
}

const meta = {
  title: 'Bazaar/NotificationsMenu',
  component: NotificationsMenuDemo,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '40vh', p: 2 }}>
        <Stack direction="row" justifyContent="flex-end">
          <Story />
        </Stack>
      </Box>
    ),
  ],
  args: {
    onNotificationsOpen: fn(),
    onMarkAllRead: fn(),
    onViewAll: fn(),
    onItemClick: fn(),
  },
} satisfies Meta<typeof NotificationsMenuDemo>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const doc = within(canvasElement.ownerDocument.body)

    await userEvent.click(canvas.getByRole('button', { name: /notificaciones/i }))
    await expect(await doc.findByRole('heading', { name: /^notificaciones$/i })).toBeInTheDocument()
    await expect(doc.getByText(/marcar todas como leídas/i)).toBeInTheDocument()
    await expect(doc.getByText(/Reloj Cerámico/i)).toBeInTheDocument()
    await expect(args.onNotificationsOpen).toHaveBeenCalled()

    await userEvent.click(doc.getByRole('button', { name: /marcar todas como leídas/i }))
    await expect(args.onMarkAllRead).toHaveBeenCalled()

    await userEvent.click(doc.getByRole('button', { name: /ver todas las notificaciones/i }))
    await expect(args.onViewAll).toHaveBeenCalled()
  },
}

export const ListaVacia: Story = {
  args: {
    items: [],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const doc = within(canvasElement.ownerDocument.body)
    await userEvent.click(canvas.getByRole('button', { name: /notificaciones/i }))
    await expect(await doc.findByText(/no hay notificaciones nuevas/i)).toBeInTheDocument()
  },
}

export const DatosPersonalizados: Story = {
  args: {
    items: [defaultNotificationItems[0]!],
  },
}
