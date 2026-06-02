import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'
import { http, HttpResponse } from 'msw'

import { adminProductsListFixture } from '@/app/lib/fixtures/admin-products-list'
import type { ProductsDirectoryRemoteProps } from '@/app/components/table/product-table/ProductsDirectory'
import {
  PRODUCTS_DIRECTORY_DEFAULT_ENDPOINT,
  ProductsDirectory,
} from '@/app/components/table/product-table/ProductsDirectory'

import { adminProductsMswHandlers } from '@/stories/msw/admin-products-list'

function ProductsDirectoryRemoteDemo(props: ProductsDirectoryRemoteProps) {
  return <ProductsDirectory {...props} />
}

const meta = {
  title: 'Bazaar/ProductsDirectory (remoto)',
  component: ProductsDirectoryRemoteDemo,
  parameters: {
    layout: 'fullscreen',
    msw: { handlers: adminProductsMswHandlers },
  },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '60vh', p: { xs: 2, sm: 3 } }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    listEndpoint: PRODUCTS_DIRECTORY_DEFAULT_ENDPOINT,
  },
} satisfies Meta<typeof ProductsDirectoryRemoteDemo>

export default meta
type Story = StoryObj<typeof meta>

export const ListaDesdeBff: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText('Reloj Cerámico Minimal')).toBeInTheDocument()
    await expect(await canvas.findByText('Laura Mitre')).toBeInTheDocument()
    await expect(canvas.getByText(/mostrando/i)).toHaveTextContent(/142/)
  },
}

export const ErrorHttp: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/products', () => HttpResponse.json({ message: 'falló' }, { status: 503 })),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const retry = await canvas.findByRole('button', { name: /reintentar/i })
    await expect(retry).toBeInTheDocument()
    await userEvent.click(retry)
  },
}

export const Vacio: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/products', () =>
          HttpResponse.json({
            data: [],
            pagination: { page: 1, pageSize: 5, total: 0, totalPages: 1, hasMore: false },
          }),
        ),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText(/no hay productos para mostrar/i)).toBeInTheDocument()
  },
}

export const FiltroSinResultados: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/admin/products', () =>
          HttpResponse.json({
            data: [adminProductsListFixture.data[0]],
            pagination: { page: 1, pageSize: 5, total: 1, totalPages: 1, hasMore: false },
          }),
        ),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText('Reloj Cerámico Minimal')).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /^deshabilitado$/i }))
    await expect(await canvas.findByText(/no hay productos en este filtro/i)).toBeInTheDocument()
  },
}
