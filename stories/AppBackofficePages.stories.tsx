import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import type { ReactNode } from 'react'
import { expect, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'
import { http, HttpResponse } from 'msw'

import DashboardPage from '@/app/(backoffice)/page'
import MetricasPage from '@/app/(backoffice)/metricas/page'
import UsuariosPage from '@/app/(backoffice)/usuarios/page'

import { adminUserMetricsFixture } from '@/app/lib/fixtures/admin-user-metrics'

import { OrdersDirectory } from '@/app/components/table/order-table/OrdersDirectory'
import { PRODUCTS_DIRECTORY_DEFAULT_ENDPOINT, ProductsDirectory } from '@/app/components/table/product-table/ProductsDirectory'
import { adminProductsMswHandlers } from '@/stories/msw/admin-products-list'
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
    // KPIs: usuarios (fixture total 128), productos (540) y órdenes (87).
    await expect(await canvas.findByText('128', {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(await canvas.findByText('540', {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(await canvas.findByText('87', {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(canvas.getByText(/profiles in the directory/i)).toBeInTheDocument()
    await expect(canvas.getByText(/items in the catalog/i)).toBeInTheDocument()
    await expect(canvas.getByText(/microservices/i)).toBeInTheDocument()
    // Mientras los probes están `pending`, las tarjetas son skeleton (el nombre va solo al `aria-label`).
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
    { id: 1024, buyerId: 'fixture-uid-laura', totalAmount: 48900, status: 'paid', createdAt: '2026-05-21T14:30:00.000Z' },
    { id: 1023, buyerId: 'buyer-zzzzzz000000', totalAmount: 12000, status: 'pending', createdAt: '2026-05-20T09:05:00.000Z' },
  ],
  pagination: { page: 1, pageSize: 10, total: 2, totalPages: 1, hasMore: false },
}

const emptyOrdersResponse = {
  data: [],
  pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0, hasMore: false },
}

export const Ordenes: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/orders', () => HttpResponse.json(ordersListResponse)),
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

    // Filtrar por estado ejercita el toolbar + refetch (vuelve a la página 1).
    await userEvent.click(await canvas.findByRole('button', { name: /^paid$/i }))
    await expect(await canvas.findByText('#1024', {}, { timeout: 8000 })).toBeInTheDocument()
  },
}

/** En mobile las órdenes se muestran como tarjetas (sin scroll horizontal). */
export const OrdenesMobile: Story = {
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
    msw: {
      handlers: [
        http.get('/api/gateway/admin/orders', () => HttpResponse.json(ordersListResponse)),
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
    await expect(await canvas.findByText(/1,284/, {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(await canvas.findByRole('button', { name: /^7 days$/i }, { timeout: 12_000 })).toBeInTheDocument()
  },
}
