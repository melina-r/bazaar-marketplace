import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import type { ReactNode } from 'react'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'
import { http, HttpResponse } from 'msw'

import DashboardPage from '@/app/(backoffice)/page'
import MetricasPage from '@/app/(backoffice)/metricas/page'
import OrdenesPage from '@/app/(backoffice)/ordenes/page'
import UsuariosPage from '@/app/(backoffice)/usuarios/page'

import { adminUserMetricsFixture } from '@/app/lib/fixtures/admin-user-metrics'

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

export const Dashboard: Story = {
  parameters: { msw: { handlers: [stitchListaUsersHandler] } },
  render: () => (
    <PageWrap>
      <DashboardPage />
    </PageWrap>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByRole('heading', { name: /^dashboard$/i }, { timeout: 12_000 })).toBeInTheDocument()
    await expect(await canvas.findByText('128', {}, { timeout: 8000 })).toBeInTheDocument()
    await expect(canvas.getByText(/profiles in the directory/i)).toBeInTheDocument()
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

export const Ordenes: Story = {
  render: () => (
    <PageWrap>
      <OrdenesPage />
    </PageWrap>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText(/orders:/i, {}, { timeout: 8000 })).toBeInTheDocument()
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
