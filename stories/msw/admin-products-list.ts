import { http, HttpResponse } from 'msw'

import { adminProductsListFixture } from '@/app/lib/fixtures/admin-products-list'

export const adminProductsListHandler = http.get('/api/gateway/admin/products', () =>
  HttpResponse.json(adminProductsListFixture),
)
