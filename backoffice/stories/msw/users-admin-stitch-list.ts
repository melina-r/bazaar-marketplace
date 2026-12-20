import { http, HttpResponse } from 'msw'

import { adminUserProfilesListFixture } from '@/app/lib/fixtures/admin-user-profiles-list'

/** Mock alineado al Stitch: 5 filas visibles, total 128, paginación de 5 por página. */
export const stitchListaUsersResponse = adminUserProfilesListFixture

export const stitchListaUsersHandler = http.get('/api/gateway/admin/user-profiles', () =>
  HttpResponse.json(stitchListaUsersResponse),
)
