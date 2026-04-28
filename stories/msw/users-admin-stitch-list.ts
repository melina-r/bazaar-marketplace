import { http, HttpResponse } from 'msw'

import { adminUsersListFixture } from '@/app/lib/fixtures/admin-users-list'

/** Mock alineado al Stitch: 4 filas visibles, total 128, paginación de 4 por página. */
export const stitchListaUsersResponse = adminUsersListFixture

export const stitchListaUsersHandler = http.get('/api/gateway/admin/users', () =>
  HttpResponse.json(stitchListaUsersResponse),
)
