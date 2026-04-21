import { http, HttpResponse } from 'msw'

/** Mock alineado al Stitch: 4 filas visibles, total 128, paginación de 4 por página. */
export const stitchListaUsersResponse = {
  users: [
    {
      id: 'u1',
      fullName: 'Laura Mitre',
      email: 'laura@bazaar.com.ar',
      subtitle: 'Curador Nivel 3',
      registeredAt: '2023-10-12T12:00:00.000Z',
      blocked: false,
    },
    {
      id: 'u2',
      fullName: 'Marcos Díaz',
      email: 'marcos@bazaar.com.ar',
      subtitle: 'Vendedor verificado',
      registeredAt: '2023-09-01',
      blocked: false,
    },
    {
      id: 'u3',
      fullName: 'Sofía Ocampo',
      email: 'sofia@bazaar.com.ar',
      subtitle: 'Curador Nivel 1',
      registeredAt: '2024-01-15',
      blocked: false,
    },
    {
      id: 'u4',
      fullName: 'Leo Gómez',
      email: 'leo.admin@bazaar.com.ar',
      subtitle: 'Administrador',
      registeredAt: '2023-05-20',
      blocked: true,
    },
  ],
  total: 128,
  page: 1,
  pageSize: 4,
} as const

export const stitchListaUsersHandler = http.get('/api/gateway/admin/users', () =>
  HttpResponse.json(stitchListaUsersResponse),
)
