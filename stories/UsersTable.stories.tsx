import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { delay, http, HttpResponse } from 'msw'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

import { UsersDirectory } from '@/app/components/table/user-table/UsersDirectory'
import { parseAdminUserProfilesGatewayResponse } from '@/app/lib/user-profiles-gateway-response'
import { adminUserProfilesListFixture } from '@/app/lib/fixtures/admin-user-profiles-list'
import { stitchListaUsersHandler, stitchListaUsersResponse } from '@/stories/msw/users-admin-stitch-list'

const isBlockedByUsername: Record<string, boolean> = {
  'ana.martinez': false,
  'ops.alt': true,
}

const sampleProfilesMixed = {
  data: [
    {
      id: 1,
      userId: 'uid-ana',
      username: 'ana.martinez',
      email: 'ana.martinez@bazaar.test',
      firstName: 'Ana',
      lastName: 'Martínez',
      imageUri: 'https://picsum.photos/seed/ana/128/128',
      dni: '30123456',
      location: 'CABA, AR',
      createdAt: '2022-06-01T00:00:00.000Z',
      updatedAt: '2024-03-10T09:00:00.000Z',
      isBlocked: isBlockedByUsername['ana.martinez'],
    },
    {
      id: 2,
      userId: 'uid-ops',
      username: 'ops.alt',
      email: 'ops.alt@bazaar.test',
      firstName: 'Ops',
      lastName: 'Alt',
      imageUri: 'https://picsum.photos/seed/ops/128/128',
      dni: '28999888',
      location: 'Córdoba, AR',
      createdAt: '2021-12-12T00:00:00.000Z',
      updatedAt: '2024-02-01T13:00:00.000Z',
      isBlocked: isBlockedByUsername['ops.alt'],
    },
  ],
  page: 1,
  pageSize: 2,
  count: 2,
}

const meta = {
  title: 'Bazaar/UsersTable',
  component: UsersDirectory,
  parameters: {
    layout: 'padded',
  },
  args: {
    onAdminStatusActionClick: fn(),
  },
} satisfies Meta<typeof UsersDirectory>

export default meta
type Story = StoryObj<typeof meta>

export const BuscadorPorNombre: Story = {
  name: 'Buscador (query `name`)',
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/user-profiles', ({ request }) => {
          const url = new URL(request.url)
          const name = url.searchParams.get('name')
          if (name) {
            expect(name).toBe('Laura')
          }
          return HttpResponse.json(adminUserProfilesListFixture)
        }),
      ],
    },
  },
  play: async ({ canvas }) => {
    const search = await canvas.findByRole(
      'searchbox',
      { name: /search users by name or email/i },
      { timeout: 10_000 },
    )
    await userEvent.type(search, 'Laura')
    await expect(await canvas.findByText('Laura Mitre', {}, { timeout: 8000 })).toBeInTheDocument()
  },
}

export const BuscadorPorEmail: Story = {
  name: 'Buscador (query `email`)',
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/user-profiles', ({ request }) => {
          const url = new URL(request.url)
          const email = url.searchParams.get('email')
          if (email) {
            expect(email).toBe('laura.mitre@bazaar.test')
          }
          return HttpResponse.json(adminUserProfilesListFixture)
        }),
      ],
    },
  },
  play: async ({ canvas }) => {
    const search = await canvas.findByRole(
      'searchbox',
      { name: /search users by name or email/i },
      { timeout: 10_000 },
    )
    await userEvent.type(search, 'laura.mitre@bazaar.test')
    await expect(await canvas.findByText('Laura Mitre', {}, { timeout: 8000 })).toBeInTheDocument()
  },
}

export const BusquedaSinResultados: Story = {
  name: 'Búsqueda sin resultados',
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/user-profiles', ({ request }) => {
          const url = new URL(request.url)
          const name = url.searchParams.get('name')
          if (name) {
            return HttpResponse.json({ data: [], count: 0, page: 1, pageSize: 5 })
          }
          return HttpResponse.json(adminUserProfilesListFixture)
        }),
      ],
    },
  },
  play: async ({ canvas }) => {
    const search = await canvas.findByRole(
      'searchbox',
      { name: /search users by name or email/i },
      { timeout: 10_000 },
    )
    await expect(await canvas.findByText('Laura Mitre', {}, { timeout: 8000 })).toBeInTheDocument()
    await userEvent.clear(search)
    await userEvent.type(search, 'SinCoincidencias', { delay: 30 })
    await waitFor(
      () => {
        expect(canvas.getByText(/no users match your search/i)).toBeInTheDocument()
      },
      { timeout: 8000 },
    )
    await userEvent.click(canvas.getAllByRole('button', { name: /clear search/i })[0]!)
    await expect(await canvas.findByText('Laura Mitre', {}, { timeout: 8000 })).toBeInTheDocument()
  },
}

export const ListaStitch: Story = {
  name: 'Lista (mock Stitch)',
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/user-profiles', async () => {
          await delay(1200)
          return HttpResponse.json(stitchListaUsersResponse)
        }),
      ],
    },
  },
  play: async ({ canvas }) => {
    const table = await canvas.findByRole('table', { name: /backoffice users table/i }, { timeout: 4000 })
    await expect(table).toBeInTheDocument()
    await expect(canvas.getByRole('columnheader', { name: /profile/i })).toBeInTheDocument()
    await expect(canvas.getByRole('columnheader', { name: /^email$/i })).toBeInTheDocument()
    await expect(canvas.getByRole('columnheader', { name: /^dni$/i })).toBeInTheDocument()
    await expect(canvas.getByRole('columnheader', { name: /location/i })).toBeInTheDocument()
    await expect(canvas.getByRole('columnheader', { name: /^joined$/i })).toBeInTheDocument()
    await expect(await canvas.findByText('Laura Mitre', {}, { timeout: 6000 })).toBeInTheDocument()
    await expect(canvas.getByText('laura.mitre@bazaar.test')).toBeInTheDocument()
    await expect(canvas.getByText('@laura.mitre')).toBeInTheDocument()
    await expect(canvas.getByText(/showing/i)).toHaveTextContent(/5/)
    await expect(canvas.getByText(/showing/i)).toHaveTextContent(/128/)
    // Acción única por fila según `adminStatus`: la fixture tiene mezcla allowed/blocked.
    await expect(canvas.getByRole('button', { name: /block laura mitre/i })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /unblock marcos d/i })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /^refresh$/i }))
    await expect(await canvas.findByText('Laura Mitre', {}, { timeout: 8000 })).toBeInTheDocument()
  },
}

const seisPerfiles = {
  data: Array.from({ length: 6 }, (_, i) => ({
    id: 1000 + i,
    userId: `fixture-uid-${i}`,
    username: `usuario.${i + 1}`,
    email: `usuario.${i + 1}@bazaar.test`,
    firstName: `Usuario`,
    lastName: `${i + 1}`,
    imageUri: `https://picsum.photos/seed/u${i + 1}/128/128`,
    dni: `30${100000 + i}`,
    location: 'AR',
    createdAt: '2023-01-01T00:00:00.000Z',
    updatedAt: '2023-01-02T00:00:00.000Z',
    isBlocked: i % 2 !== 0,
  })),
  page: 1,
  pageSize: 5,
  count: 6,
}

export const Paginacion: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/user-profiles', ({ request }) => {
          const url = new URL(request.url)
          const page = Number(url.searchParams.get('page') ?? '1')
          const pageSize = Number(url.searchParams.get('pageSize') ?? '5')
          const start = (page - 1) * pageSize
          const data = seisPerfiles.data.slice(start, start + pageSize)
          return HttpResponse.json({ data, count: seisPerfiles.count, page, pageSize })
        }),
      ],
    },
  },
  play: async ({ canvas }) => {
    await canvas.findByText('Usuario 1')
    await expect(canvas.queryByText('Usuario 6')).not.toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /go to page 2/i }))
    await expect(await canvas.findByText('Usuario 6', {}, { timeout: 4000 })).toBeInTheDocument()
  },
}

export const ParserListaMixta: Story = {
  name: 'Parser (array + filas inválidas)',
  parameters: {
    msw: {
      handlers: [http.get('/api/gateway/admin/user-profiles', () => HttpResponse.json(sampleProfilesMixed))],
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Ana Martínez')).toBeInTheDocument()
    await expect(canvas.getByText('Ops Alt')).toBeInTheDocument()
    await expect(parseAdminUserProfilesGatewayResponse(sampleProfilesMixed).rows.length).toBe(2)
  },
}

/** Solo `play`: bordes del parser / gateway sin montar la tabla. */
export const ParserBordes: Story = {
  name: 'Parser (JSON nulo, envelope sin lista, fechas)',
  render: () => <></>,
  play: async () => {
    await expect(parseAdminUserProfilesGatewayResponse(null)).toEqual(
      expect.objectContaining({ rows: [], total: 0, page: 1 }),
    )
    await expect(parseAdminUserProfilesGatewayResponse({ count: 3 }).rows).toEqual([])

    const r = parseAdminUserProfilesGatewayResponse(adminUserProfilesListFixture)
    await expect(r.rows.length).toBeGreaterThan(0)

    const conPaginacion = parseAdminUserProfilesGatewayResponse({
      data: adminUserProfilesListFixture.data.slice(0, 1),
      count: 20,
      page: 4,
      pageSize: 3,
    })
    await expect(conPaginacion.page).toBe(4)
    await expect(conPaginacion.pageSize).toBe(3)

    const sinPageEnBody = parseAdminUserProfilesGatewayResponse({
      data: adminUserProfilesListFixture.data.slice(0, 2),
      count: 2,
    })
    await expect(sinPageEnBody.page).toBe(1)
    await expect(sinPageEnBody.pageSize).toBe(2)

    const pageInferiorUmbral = parseAdminUserProfilesGatewayResponse({
      data: adminUserProfilesListFixture.data.slice(0, 1),
      count: 1,
      page: -1,
    })
    await expect(pageInferiorUmbral.page).toBe(1)

    const vistaPublica = parseAdminUserProfilesGatewayResponse({
      data: [
        {
          id: 99,
          username: 'solo.publico',
          firstName: 'Vista',
          lastName: 'Pública',
          imageUri: '',
          since: '2020-01-01T00:00:00.000Z',
        },
      ],
      count: 1,
      page: 1,
      pageSize: 1,
    })
    await expect(vistaPublica.rows).toHaveLength(1)
    await expect(vistaPublica.rows[0].dni).toBe('—')
    await expect(vistaPublica.rows[0].adminStatus).toBe('allowed')
  },
}

/** Objeto con `users` vacíos (no array raíz). */
export const RespuestaSinArray: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/user-profiles', () =>
          HttpResponse.json({ data: [], count: 0, page: 1, pageSize: 5 }),
        ),
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('status')).toHaveTextContent(/no users to display/i)
  },
}

export const Vacio: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/user-profiles', () =>
          HttpResponse.json({ data: [], count: 0, page: 1, pageSize: 5 }),
        ),
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('status')).toHaveTextContent(/no users to display/i)
  },
}

export const ErrorServidor: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/user-profiles', () =>
          HttpResponse.json({ message: 'Service unavailable' }, { status: 503 }),
        ),
      ],
    },
  },
  play: async ({ canvas }) => {
    const alert = await canvas.findByRole('alert')
    await expect(alert).toHaveTextContent(/connection error/i)
    await expect(alert).toHaveTextContent(/user list/i)
    await expect(alert).toHaveTextContent(/503/)
    await expect(canvas.getByRole('button', { name: /^try again$/i })).toBeInTheDocument()
    await expect(canvas.getByRole('link', { name: /system status/i })).toBeInTheDocument()
  },
}

export const Cargando: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/user-profiles', async () => {
          await delay('infinite')
          return HttpResponse.json({ data: [], count: 0, page: 1, pageSize: 5 })
        }),
      ],
    },
  },
  play: async ({ canvas }) => {
    const table = await canvas.findByRole('table', { name: /backoffice users table/i })
    await expect(table).toHaveAttribute('aria-busy', 'true')
    await expect(canvas.getByRole('columnheader', { name: /^joined$/i })).toBeInTheDocument()
  },
}

/** En mobile la tabla se reemplaza por tarjetas apiladas (sin scroll horizontal). */
export const Mobile: Story = {
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
    msw: { handlers: [stitchListaUsersHandler] },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Laura Mitre', {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(canvas.getByText('laura.mitre@bazaar.test')).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /block laura mitre/i })).toBeInTheDocument()
  },
}

export const AccionBloquearDesbloquear: Story = {
  parameters: {
    msw: {
      handlers: [stitchListaUsersHandler],
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await canvas.findByText('Laura Mitre')

    // Laura está `allowed` ⇒ aparece "Bloquear".
    const bloquearLaura = canvas.getByRole('button', { name: /block laura mitre/i })
    await userEvent.click(bloquearLaura)
    await expect(args.onAdminStatusActionClick).toHaveBeenCalledTimes(1)

    const desbloquearMarcos = canvas.getByRole('button', { name: /unblock marcos d/i })
    await userEvent.click(desbloquearMarcos)
    await expect(args.onAdminStatusActionClick).toHaveBeenCalledTimes(2)
  },
}
