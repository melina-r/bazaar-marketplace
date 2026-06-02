import { http, HttpResponse } from 'msw'

import { adminProductsListFixture } from '@/app/lib/fixtures/admin-products-list'

import { adminUserProfileDetailHandler } from '@/stories/msw/admin-user-profile-detail'
import { stitchListaUsersHandler } from '@/stories/msw/users-admin-stitch-list'

export const adminProductsListHandler = http.get('/api/gateway/admin/products', () =>
  HttpResponse.json(adminProductsListFixture),
)

export const adminProductsMswHandlers = [
  adminProductsListHandler,
  stitchListaUsersHandler,
  adminUserProfileDetailHandler,
]
