import { http, HttpResponse } from 'msw'

import { adminProductsListFixture } from '@/app/lib/fixtures/admin-products-list'

import { adminUserProfileDetailHandler } from '@/stories/msw/admin-user-profile-detail'
import { stitchListaUsersHandler } from '@/stories/msw/users-admin-stitch-list'

export const adminProductsListHandler = http.get('/api/gateway/admin/products', ({ request }) => {
  const url = new URL(request.url)
  const query = url.searchParams.get('query')?.trim().toLowerCase() ?? ''
  if (!query) return HttpResponse.json(adminProductsListFixture)

  const filtered = adminProductsListFixture.data.filter((row) => row.title.toLowerCase().includes(query))
  return HttpResponse.json({
    ...adminProductsListFixture,
    data: filtered,
    pagination: {
      ...adminProductsListFixture.pagination,
      total: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / adminProductsListFixture.pagination.pageSize)),
      hasMore: false,
    },
  })
})

export const adminProductDetailHandler = http.get('/api/gateway/admin/products/:id', ({ params }) => {
  const key = String(params.id)
  const product = adminProductsListFixture.data.find((item) => String(item.id) === key)
  if (!product) {
    return HttpResponse.json({ title: 'Not Found', status: 404, detail: 'Product not found' }, { status: 404 })
  }
  return HttpResponse.json(product)
})

export const adminProductsMswHandlers = [
  adminProductsListHandler,
  adminProductDetailHandler,
  stitchListaUsersHandler,
  adminUserProfileDetailHandler,
]
