import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import type { ReactNode } from 'react'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'

import DashboardPage from '@/app/(backoffice)/page'
import MetricasPage from '@/app/(backoffice)/metricas/page'
import OrdenesPage from '@/app/(backoffice)/ordenes/page'
import UsuariosPage from '@/app/(backoffice)/usuarios/page'

import { PRODUCTS_DIRECTORY_DEFAULT_ENDPOINT, ProductsDirectory } from '@/app/components/table/product-table/ProductsDirectory'
import { adminProductsListHandler } from '@/stories/msw/admin-products-list'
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
  render: () => (
    <PageWrap>
      <DashboardPage />
    </PageWrap>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { name: /^panel$/i })).toBeInTheDocument()
    await expect(canvas.getByText(/microservicios/i)).toBeInTheDocument()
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
    await expect(await canvas.findByRole('heading', { name: /^usuarios$/i, level: 2 })).toBeInTheDocument()
  },
}

export const Productos: Story = {
  parameters: { msw: { handlers: [adminProductsListHandler] } },
  render: () => (
    <PageWrap>
      {/* `ProductosPageClient` usa `useRouter()` (no disponible aquí); el listado real se cubre con MSW. */}
      <ProductsDirectory listEndpoint={PRODUCTS_DIRECTORY_DEFAULT_ENDPOINT} />
    </PageWrap>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByRole('heading', { name: /^productos$/i, level: 2 })).toBeInTheDocument()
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
    await expect(canvas.getByText(/órdenes:/i)).toBeInTheDocument()
  },
}

export const Metricas: Story = {
  render: () => (
    <PageWrap>
      <MetricasPage />
    </PageWrap>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: /exportar csv/i })).toBeInTheDocument()
    await expect(canvas.getByText(/evolución de usuarios/i)).toBeInTheDocument()
  },
}
