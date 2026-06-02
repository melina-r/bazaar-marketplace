import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { http, HttpResponse, delay } from 'msw'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import { UsuariosPageClient } from '@/app/(backoffice)/usuarios/UsuariosPageClient'
import { adminUserProfilesListFixture } from '@/app/lib/fixtures/admin-user-profiles-list'

const okListHandler = http.get('/api/gateway/admin/user-profiles', () =>
  HttpResponse.json(adminUserProfilesListFixture),
)

const meta = {
  title: 'Bazaar/Pages/Usuarios (integración)',
  component: UsuariosPageClient,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof UsuariosPageClient>

export default meta
type Story = StoryObj<typeof meta>

export const BloquearUsuarioOk: Story = {
  parameters: {
    msw: {
      handlers: [
        okListHandler,
        http.post('/api/gateway/admin/user-profiles/:id/block', async () => {
          await delay(120)
          return new HttpResponse(null, { status: 204 })
        }),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const doc = within(canvasElement.ownerDocument.body)

    await canvas.findByText('Laura Mitre')

    await userEvent.click(canvas.getByRole('button', { name: /block laura mitre/i }))
    const dialog = await doc.findByRole('dialog', { name: /block user/i })
    await expect(within(dialog).getByText(/laura mitre/i)).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: /^block$/i }))

    await waitFor(() => expect(doc.queryByRole('dialog')).not.toBeInTheDocument(), { timeout: 4000 })
    const toast = await doc.findByText(/user blocked successfully/i, {}, { timeout: 4000 })
    await expect(toast).toBeInTheDocument()
  },
}

export const DesbloquearUsuarioOk: Story = {
  parameters: {
    msw: {
      handlers: [
        okListHandler,
        http.post('/api/gateway/admin/user-profiles/:id/activate', async () => {
          await delay(120)
          return new HttpResponse(null, { status: 204 })
        }),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const doc = within(canvasElement.ownerDocument.body)

    await canvas.findByText('Marcos Díaz')

    await userEvent.click(canvas.getByRole('button', { name: /unblock marcos d/i }))
    const dialog = await doc.findByRole('dialog', { name: /unblock user/i })
    await userEvent.click(within(dialog).getByRole('button', { name: /^unblock$/i }))

    await waitFor(() => expect(doc.queryByRole('dialog')).not.toBeInTheDocument(), { timeout: 4000 })
    const toast = await doc.findByText(/user unblocked successfully/i, {}, { timeout: 4000 })
    await expect(toast).toBeInTheDocument()
  },
}

export const CancelarConfirmacion: Story = {
  parameters: { msw: { handlers: [okListHandler] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const doc = within(canvasElement.ownerDocument.body)

    await canvas.findByText('Laura Mitre')
    await userEvent.click(canvas.getByRole('button', { name: /block laura mitre/i }))
    const dialog = await doc.findByRole('dialog', { name: /block user/i })

    await userEvent.click(within(dialog).getByRole('button', { name: /^cancel$/i }))
    await waitFor(() => expect(doc.queryByRole('dialog')).not.toBeInTheDocument(), { timeout: 4000 })
    await expect(doc.queryByText(/user blocked successfully/i)).not.toBeInTheDocument()
  },
}

export const ErrorAlBloquear: Story = {
  parameters: {
    msw: {
      handlers: [
        okListHandler,
        http.post('/api/gateway/admin/user-profiles/:id/block', () =>
          HttpResponse.json(
            {
              type: 'about:blank',
              title: 'Validation error',
              status: 422,
              detail: 'No se pudo bloquear: el usuario está en proceso de baja.',
              instance: '/api/admin/user-profiles/101/block',
            },
            { status: 422 },
          ),
        ),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const doc = within(canvasElement.ownerDocument.body)

    await canvas.findByText('Laura Mitre')
    await userEvent.click(canvas.getByRole('button', { name: /block laura mitre/i }))
    const dialog = await doc.findByRole('dialog', { name: /block user/i })
    await userEvent.click(within(dialog).getByRole('button', { name: /^block$/i }))

    const toast = await doc.findByText(/no se pudo bloquear: el usuario est/i, {}, { timeout: 6000 })
    await expect(toast).toBeInTheDocument()
  },
}
