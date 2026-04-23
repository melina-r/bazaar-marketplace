import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { delay, http, HttpResponse } from 'msw'
import { expect, fn, userEvent, within } from 'storybook/test'

import { parseUsersGatewayResponse, parseUsersPayload } from '@/app/components/table/user-table/UsersTable'
import { UsersDirectory } from '@/app/components/table/user-table/UsersDirectory'
import { stitchListaUsersHandler, stitchListaUsersResponse } from '@/stories/msw/users-admin-stitch-list'

/** Payload mixto para `parseUsersPayload` (campos alternativos + basura). */
const sampleUsersLegacy = [
  {
    id: 'x1',
    email: 'ana.curadora@bazaar.com.ar',
    fullName: 'Ana Martínez',
    role: 'Curadora',
    registered_at: '2022-06-01',
    blocked: false,
  },
  {
    id: 'x2',
    email: 'ops@bazaar.com.ar',
    full_name: 'Ops Alt',
    disabled: true,
    createdAt: '2021-12-12',
  },
  null,
  {},
]

const meta = {
  title: 'Bazaar/UsersTable',
  component: UsersDirectory,
  parameters: {
    layout: 'padded',
  },
  args: {
    onViewUser: fn(),
    onMoreActions: fn(),
  },
} satisfies Meta<typeof UsersDirectory>

export default meta
type Story = StoryObj<typeof meta>

export const ListaStitch: Story = {
  name: 'Lista (mock Stitch)',
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/users', async () => {
          await delay(1200)
          return HttpResponse.json(stitchListaUsersResponse)
        }),
      ],
    },
  },
  play: async ({ canvas }) => {
    const table = await canvas.findByRole('table', { name: /tabla de usuarios del backoffice/i }, { timeout: 4000 })
    await expect(table).toBeInTheDocument()
    await expect(canvas.getByRole('columnheader', { name: /usuario/i })).toBeInTheDocument()
    await expect(canvas.getByRole('columnheader', { name: /rol asignado/i })).toBeInTheDocument()
    await expect(canvas.getByRole('columnheader', { name: /última actividad/i })).toBeInTheDocument()
    await expect(canvas.getByText('Laura Mitre')).toBeInTheDocument()
    await expect(canvas.getByText('laura@bazaar.com.ar')).toBeInTheDocument()
    await expect(canvas.getByText('Curador Nivel 3')).toBeInTheDocument()
    await expect(canvas.getByText(/mostrando/i)).toHaveTextContent(/4/)
    await expect(canvas.getByText(/mostrando/i)).toHaveTextContent(/128/)
    await expect(canvas.getAllByRole('button', { name: /^ver$/i }).length).toBeGreaterThanOrEqual(1)
    await userEvent.click(canvas.getByRole('button', { name: /actualizar/i }))
    await expect(await canvas.findByText('Laura Mitre')).toBeInTheDocument()
  },
}

export const FiltroBloqueados: Story = {
  parameters: {
    msw: {
      handlers: [stitchListaUsersHandler],
    },
  },
  play: async ({ canvas }) => {
    await canvas.findByText('Laura Mitre')
    await userEvent.click(canvas.getByRole('button', { name: /^bloqueados$/i }))
    await expect(canvas.queryByText('Laura Mitre')).not.toBeInTheDocument()
    await expect(canvas.getByText('Leo Gómez')).toBeInTheDocument()
  },
}

export const FiltroActivos: Story = {
  parameters: {
    msw: {
      handlers: [stitchListaUsersHandler],
    },
  },
  play: async ({ canvas }) => {
    await canvas.findByText('Leo Gómez')
    await userEvent.click(canvas.getByRole('button', { name: /^activos$/i }))
    await expect(canvas.queryByText('Leo Gómez')).not.toBeInTheDocument()
    await expect(canvas.getByText('Laura Mitre')).toBeInTheDocument()
  },
}

const seisUsuarios = {
  users: Array.from({ length: 6 }, (_, i) => ({
    id: `p${i}`,
    fullName: `Usuario ${i + 1}`,
    email: `u${i + 1}@bazaar.com.ar`,
    subtitle: 'Rol demo',
    registeredAt: '2023-01-01',
    blocked: false,
  })),
  total: 6,
  pageSize: 4,
}

export const Paginacion: Story = {
  parameters: {
    msw: {
      handlers: [http.get('/api/gateway/admin/users', () => HttpResponse.json(seisUsuarios))],
    },
  },
  play: async ({ canvas }) => {
    await canvas.findByText('Usuario 1')
    await expect(canvas.queryByText('Usuario 5')).not.toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /go to page 2/i }))
    await expect(canvas.getByText('Usuario 5')).toBeInTheDocument()
  },
}

export const EnvelopeData: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/users', () =>
          HttpResponse.json({
            data: [
              {
                id: 'd1',
                email: 'data-key@bazaar.com.ar',
                fullName: 'Clave Data',
                subtitle: 'QA',
                registeredAt: '2024-06-15',
                blocked: false,
                avatar_url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCvlJZf5ni-dVArUCg9AVPWfNWczKc0T9zzIc_co0oDTWTV6McenuVybOpy-1z-m5-nj9DT3cvizJvbVDOurxqcUqjJz87on-zR4GwxwmCpXteg7cruIbo1ZR2n4O7bRIHa2VVBCpMlsgFi8keJd98mqllbXjZeBuwK4GByaI7YxBoIzd2Tlqqo-9MIPHXWls0okQtOKO4Gv-zM7gOO_S6BVA-eEJ7vxslQEiE7RDRIk5WuHy6MW9cowbNsfM0Obo6IqHQb2I77WQo',
              },
            ],
            total: 1,
            page: 1,
            page_size: 10,
          }),
        ),
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Clave Data')).toBeInTheDocument()
  },
}

export const EnvelopeItems: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/users', () =>
          HttpResponse.json({
            items: [
              {
                id: 'i1',
                email: 'items@bazaar.com.ar',
                fullName: 'Clave Items',
                role: 'Ops',
                createdAt: 1_704_067_200_000,
                blocked: true,
              },
            ],
            total: 40,
          }),
        ),
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Clave Items')).toBeInTheDocument()
  },
}

export const ParserLegacy: Story = {
  name: 'Parser (array + campos viejos)',
  parameters: {
    msw: {
      handlers: [http.get('/api/gateway/admin/users', () => HttpResponse.json(sampleUsersLegacy))],
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Ana Martínez')).toBeInTheDocument()
    await expect(canvas.getByText('Ops Alt')).toBeInTheDocument()
    await expect(parseUsersPayload(sampleUsersLegacy).length).toBe(2)
  },
}

/** Solo `play`: bordes del parser / gateway sin montar la tabla. */
export const ParserBordes: Story = {
  name: 'Parser (JSON nulo, envelope sin lista, fechas)',
  render: () => <></>,
  play: async () => {
    await expect(parseUsersGatewayResponse(null)).toEqual(
      expect.objectContaining({ rows: [], total: 0, page: 1, pageSize: 4 }),
    )
    await expect(parseUsersGatewayResponse({ total: 3, page: 2 }).rows).toEqual([])

    const epoch = 1_704_067_200_000
    const conEpoch = parseUsersGatewayResponse({
      users: [{ id: 'e1', email: 'e@b.c', fullName: 'Efe', createdAt: epoch, blocked: false }],
      total: 1,
    })
    await expect(conEpoch.rows[0].registeredAt).toContain('T')

    const sinFecha = parseUsersGatewayResponse({
      users: [{ id: 's1', email: 's@b.c', fullName: 'Sin fecha', blocked: false }],
      total: 1,
    })
    await expect(sinFecha.rows[0].registeredAt).toBe('')

    const fallbackNombre = parseUsersGatewayResponse([
      { id: 'a', email: 'solo@email.ar', fullName: '', blocked: false },
    ])
    await expect(fallbackNombre.rows[0].fullName).toBe('solo@email.ar')
  },
}

/** Objeto con `users` vacíos (no array raíz). */
export const RespuestaSinArray: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/users', () =>
          HttpResponse.json({ users: [], total: 0, pageSize: 4 }),
        ),
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('status')).toHaveTextContent(/no hay usuarios/i)
  },
}

export const Vacio: Story = {
  parameters: {
    msw: {
      handlers: [http.get('/api/gateway/admin/users', () => HttpResponse.json([]))],
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('status')).toHaveTextContent(/no hay usuarios/i)
  },
}

export const ErrorServidor: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/users', () =>
          HttpResponse.json({ message: 'Service unavailable' }, { status: 503 }),
        ),
      ],
    },
  },
  play: async ({ canvas }) => {
    const alert = await canvas.findByRole('alert')
    await expect(alert).toHaveTextContent(/error de conexión/i)
    await expect(alert).toHaveTextContent(/lista de usuarios/i)
    await expect(alert).toHaveTextContent(/503/)
    await expect(canvas.getByRole('button', { name: /^reintentar$/i })).toBeInTheDocument()
    await expect(canvas.getByRole('link', { name: /ver estado del sistema/i })).toBeInTheDocument()
  },
}

export const Cargando: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/users', async () => {
          await delay('infinite')
          return HttpResponse.json([])
        }),
      ],
    },
  },
  play: async ({ canvas }) => {
    const loadingTable = await canvas.findByRole('table', { name: /cargando tabla de usuarios/i })
    await expect(loadingTable).toBeInTheDocument()
    await expect(canvas.getByRole('columnheader', { name: /última actividad/i })).toBeInTheDocument()
  },
}

export const VerYMenu: Story = {
  parameters: {
    msw: {
      handlers: [stitchListaUsersHandler],
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await canvas.findByText('Laura Mitre')
    const ver = canvas.getAllByRole('button', { name: /^ver$/i })[0]
    await userEvent.click(ver)
    await expect(args.onViewUser).toHaveBeenCalled()

    await userEvent.click(canvas.getByRole('button', { name: /más acciones para marcos/i }))
    await expect(args.onMoreActions).toHaveBeenCalled()
  },
}
