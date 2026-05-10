import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { AdminShell } from '@/app/components/AdminShell'
import { DashboardHeader } from '@/app/components/DashboardHeader'
import { Sidebar } from '@/app/components/Sidebar'
import { UsersDirectory } from '@/app/components/table/user-table/UsersDirectory'
import { delay, http, HttpResponse } from 'msw'

import { stitchListaUsersResponse } from '@/stories/msw/users-admin-stitch-list'

function UsuariosPageComposition() {
  return (
    <AdminShell
      sidebar={
        <Sidebar
          activeItem="users"
          onNavigate={fn()}
          onCollapsedChange={fn()}
        />
      }
    >
      <DashboardHeader
        searchPlaceholder="Buscar por nombre o email…"
        userName="Curador Senior"
        userRole="Admin · Panel"
        onSearchChange={fn()}
        onNotificationsClick={fn()}
        onMarkAllNotificationsRead={fn()}
        onViewAllNotifications={fn()}
        onNotificationItemClick={fn()}
        onProfileClick={fn()}
        onSettingsClick={fn()}
        onLogoutClick={fn()}
      />
      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          px: { xs: 2, sm: 3 },
          pb: 3,
          width: '100%',
        }}
      >
        <UsersDirectory onViewUser={fn()} onMoreActions={fn()} />
      </Box>
    </AdminShell>
  )
}

const meta = {
  title: 'Bazaar/Pages/Usuarios (integración)',
  component: UsuariosPageComposition,
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [
        http.get('/api/gateway/admin/user-profiles', async () => {
          await delay(1600)
          return HttpResponse.json(stitchListaUsersResponse)
        }),
      ],
    },
  },
} satisfies Meta<typeof UsuariosPageComposition>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const doc = within(canvasElement.ownerDocument.body)

    await expect(canvas.getByRole('button', { name: /^usuarios$/i })).toHaveAttribute('aria-current', 'page')

    await expect(canvas.getByRole('textbox', { name: /buscar en el panel/i })).toHaveAttribute(
      'placeholder',
      'Buscar por nombre o email…',
    )

    await userEvent.click(canvas.getByRole('button', { name: /notificaciones/i }))
    await expect(await doc.findByRole('heading', { name: /^notificaciones$/i })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')

    await userEvent.click(canvas.getByRole('button', { name: /cambiar tema/i }))
    await expect(await doc.findByRole('menu', { name: /selector de tema/i })).toBeInTheDocument()
    await userEvent.click(doc.getByRole('menuitem', { name: /cozy light/i }))

    await userEvent.click(canvas.getByRole('button', { name: /menú de usuario/i }))
    await expect(await doc.findByText(/mi perfil/i)).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')

    const table = await canvas.findByRole('table', { name: /tabla de usuarios del backoffice/i }, { timeout: 4000 })
    await expect(table).toBeInTheDocument()
    await expect(await canvas.findByText('Laura Mitre', {}, { timeout: 6000 })).toBeInTheDocument()
    await expect(canvas.getByRole('heading', { name: /^usuarios$/i, level: 2 })).toBeInTheDocument()
  },
}
