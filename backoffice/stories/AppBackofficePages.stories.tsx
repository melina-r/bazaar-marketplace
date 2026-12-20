import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import type { ReactNode } from 'react'
import { expect, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'
import { http, HttpResponse } from 'msw'

import DashboardPage from '@/app/(backoffice)/page'
import MetricasPage from '@/app/(backoffice)/metricas/page'
import UsuariosPage from '@/app/(backoffice)/usuarios/page'

import { adminOrderMetricsFixture } from '@/app/lib/fixtures/admin-order-metrics'
import { adminTopProductsFixture } from '@/app/lib/fixtures/admin-top-products'
import { adminUserMetricsFixture } from '@/app/lib/fixtures/admin-user-metrics'

import { selectOrderStatusFilter } from '@/stories/play/product-status-filter'

import { OrdersDirectory } from '@/app/components/table/order-table/OrdersDirectory'
import { PRODUCTS_DIRECTORY_DEFAULT_ENDPOINT, ProductsDirectory } from '@/app/components/table/product-table/ProductsDirectory'
import { adminProductsMswHandlers, adminProductDetailHandler } from '@/stories/msw/admin-products-list'
import { stitchListaUsersHandler } from '@/stories/msw/users-admin-stitch-list'

const meta = {
  title: 'Bazaar/App/Pages',
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function PageWrap({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '40vh', p: 2 }}>
      {children}
    </Box>
  )
}

const dashboardTotalsHandlers = [
  stitchListaUsersHandler,
  http.get('/api/gateway/admin/products', () =>
    HttpResponse.json({
      data: [],
      pagination: { page: 1, pageSize: 1, total: 540, totalPages: 540, hasMore: true },
    }),
  ),
  http.get('/api/gateway/admin/orders', () =>
    HttpResponse.json({
      data: [],
      pagination: { page: 1, pageSize: 1, total: 87, totalPages: 87, hasMore: true },
    }),
  ),
  http.get('/api/gateway/admin/metrics/orders', () => HttpResponse.json(adminOrderMetricsFixture)),
  http.get('/api/gateway/admin/metrics/users', () => HttpResponse.json(adminUserMetricsFixture)),
  http.get('/api/gateway/admin/metrics/top-products', () => HttpResponse.json(adminTopProductsFixture)),
]

export const Dashboard: Story = {
  parameters: { msw: { handlers: dashboardTotalsHandlers } },
  render: () => (
    <PageWrap>
      <DashboardPage />
    </PageWrap>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByRole('heading', { name: /^dashboard$/i }, { timeout: 12_000 })).toBeInTheDocument()
    await expect(await canvas.findByText('128', {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(await canvas.findByText('540', {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(await canvas.findByText('87', {}, { timeout: 8000 })).toBeInTheDocument()
    await expect((await canvas.findAllByText(/transacted amount/i, {}, { timeout: 8000 })).length).toBeGreaterThan(0)
    await expect((await canvas.findAllByText(/recent activity/i, {}, { timeout: 8000 })).length).toBeGreaterThan(0)
    await expect(await canvas.findByText('API Gateway', {}, { timeout: 12_000 })).toBeInTheDocument()
  },
}

export const Usuarios: Story = {
  parameters: { msw: { handlers: [stitchListaUsersHandler] } },
  render: () => (
    <PageWrap>
      <UsuariosPage />
    </PageWrap>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      await canvas.findByRole('heading', { name: /^users$/i, level: 2 }, { timeout: 12_000 }),
    ).toBeInTheDocument()
  },
}

export const Productos: Story = {
  parameters: { msw: { handlers: adminProductsMswHandlers } },
  render: () => (
    <PageWrap>
      {/* `ProductosPageClient` usa `useRouter()` (no disponible aquí); el listado real se cubre con MSW. */}
      <ProductsDirectory listEndpoint={PRODUCTS_DIRECTORY_DEFAULT_ENDPOINT} />
    </PageWrap>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByRole('heading', { name: /^products$/i, level: 2 })).toBeInTheDocument()
  },
}

const ordersListResponse = {
  data: [
    // `buyerId` coincide con `userId` de la fixture de perfiles → resuelve avatar + nombre.
    { id: 1024, buyerId: 'fixture-uid-laura', totalAmount: 48900, status: 'CONFIRMED', createdAt: '2026-05-21T14:30:00.000Z' },
    { id: 1023, buyerId: 'buyer-zzzzzz000000', totalAmount: 12000, status: 'PENDING', createdAt: '2026-05-20T09:05:00.000Z' },
  ],
  pagination: { page: 1, pageSize: 10, total: 2, totalPages: 1, hasMore: false },
}

const ordersListHandler = http.get('/api/gateway/admin/orders', ({ request }) => {
  const url = new URL(request.url)
  const status = url.searchParams.get('status')
  const orderId = url.searchParams.get('orderId')?.trim()

  let rows = ordersListResponse.data
  if (orderId) {
    rows = rows.filter((row) => String(row.id).includes(orderId))
  }
  if (status === 'CONFIRMED') {
    rows = rows.filter((row) => row.status === 'CONFIRMED')
  } else if (status === 'PENDING') {
    rows = rows.filter((row) => row.status === 'PENDING')
  }

  return HttpResponse.json({
    data: rows,
    pagination: {
      page: 1,
      pageSize: 10,
      total: rows.length,
      totalPages: rows.length > 0 ? 1 : 0,
      hasMore: false,
    },
  })
})

const emptyOrdersResponse = {
  data: [],
  pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0, hasMore: false },
}

export const Ordenes: Story = {
  parameters: {
    msw: {
      handlers: [
        ordersListHandler,
        // Resuelve el comprador (avatar + nombre) a partir del listado de perfiles.
        stitchListaUsersHandler,
      ],
    },
  },
  render: () => (
    <PageWrap>
      {/* `OrdenesPageClient` usa `useRouter()` (no disponible aquí); el listado real se cubre con MSW. */}
      <OrdersDirectory />
    </PageWrap>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      await canvas.findByRole('heading', { name: /^orders$/i, level: 2 }, { timeout: 12_000 }),
    ).toBeInTheDocument()
    await expect(await canvas.findByText('#1024', {}, { timeout: 8000 })).toBeInTheDocument()

    // El comprador se muestra con nombre resuelto (no el UID crudo).
    await expect(await canvas.findByText(/laura mitre/i, {}, { timeout: 8000 })).toBeInTheDocument()
    // Cada fila ofrece la acción "ver detalle".
    await expect((await canvas.findAllByRole('button', { name: /view detail/i })).length).toBeGreaterThan(0)

    // Filtrar por estado vía select + refetch server-side.
    await selectOrderStatusFilter(canvasElement, canvas, /^confirmed$/i)
    await expect(await canvas.findByText('#1024', {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(canvas.queryByText('#1023')).not.toBeInTheDocument()

    await userEvent.clear(await canvas.findByRole('searchbox', { name: /search orders by id/i }))
    await userEvent.type(await canvas.findByRole('searchbox', { name: /search orders by id/i }), '1024')
    await expect(await canvas.findByText('#1024', {}, { timeout: 8000 })).toBeInTheDocument()
  },
}

/** En mobile las órdenes se muestran como tarjetas (sin scroll horizontal). */
export const OrdenesMobile: Story = {
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
    msw: {
      handlers: [
        ordersListHandler,
        stitchListaUsersHandler,
      ],
    },
  },
  render: () => (
    <PageWrap>
      <OrdersDirectory />
    </PageWrap>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText('#1024', {}, { timeout: 12_000 })).toBeInTheDocument()
    await expect(await canvas.findByText(/laura mitre/i, {}, { timeout: 8000 })).toBeInTheDocument()
    await expect((await canvas.findAllByRole('button', { name: /view detail/i })).length).toBeGreaterThan(0)
  },
}

export const OrdenesVacia: Story = {
  parameters: {
    msw: {
      handlers: [http.get('/api/gateway/admin/orders', () => HttpResponse.json(emptyOrdersResponse))],
    },
  },
  render: () => (
    <PageWrap>
      <OrdersDirectory />
    </PageWrap>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText(/no orders to show/i, {}, { timeout: 12_000 })).toBeInTheDocument()
  },
}

export const OrdenesError: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/orders', () => new HttpResponse(null, { status: 500 })),
      ],
    },
  },
  render: () => (
    <PageWrap>
      <OrdersDirectory />
    </PageWrap>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      await canvas.findByText(/could not load the orders list/i, {}, { timeout: 12_000 }),
    ).toBeInTheDocument()
  },
}

export const Metricas: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/metrics/users', ({ request }) => {
          const url = new URL(request.url)
          expect(url.searchParams.get('interval')).toBeTruthy()
          expect(url.searchParams.get('startDate')).toBeTruthy()
          expect(url.searchParams.get('endDate')).toBeTruthy()
          return HttpResponse.json(adminUserMetricsFixture)
        }),
        http.get('/api/gateway/admin/metrics/orders', () => HttpResponse.json(adminOrderMetricsFixture)),
        http.get('/api/gateway/admin/metrics/top-products', () => HttpResponse.json(adminTopProductsFixture)),
        adminProductDetailHandler,
      ],
    },
  },
  render: () => (
    <PageWrap>
      <MetricasPage />
    </PageWrap>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText(/user growth/i, {}, { timeout: 8000 })).toBeInTheDocument()
    await expect((await canvas.findAllByText(/1,284/, {}, { timeout: 8000 })).length).toBeGreaterThan(0)
    await expect(await canvas.findByText(/ceramic minimal watch|reloj cerámico minimal/i, {}, { timeout: 8000 })).toBeInTheDocument()
    await expect((await canvas.findAllByRole('img', {}, { timeout: 8000 })).length).toBeGreaterThan(0)
    await expect(await canvas.findByRole('button', { name: /^7 days$/i }, { timeout: 12_000 })).toBeInTheDocument()
  },
}
