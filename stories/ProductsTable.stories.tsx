import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, waitFor } from 'storybook/test'

import Box from '@mui/material/Box'

import {
  ProductsDirectory,
  type ProductsDirectoryStaticProps,
} from '@/app/components/table/product-table/ProductsDirectory'
import { adminProductsDirectoryRows } from '@/app/lib/fixtures/admin-products-list'
import { selectProductStatusFilter } from '@/stories/play/product-status-filter'

function ProductsDirectoryStaticDemo(props: ProductsDirectoryStaticProps) {
  return <ProductsDirectory {...props} />
}

const rows = adminProductsDirectoryRows

const meta = {
  title: 'Bazaar/ProductsTable',
  component: ProductsDirectoryStaticDemo,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', p: { xs: 2, sm: 3 } }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    rows,
    totalCount: 142,
    pageSize: 3,
    onViewProduct: fn(),
    onSecondaryActionClick: fn(),
    simulateInitialLoadingMs: 1200,
  },
} satisfies Meta<typeof ProductsDirectoryStaticDemo>

export default meta
type Story = StoryObj<typeof meta>

/** En mobile los productos se muestran como tarjetas (sin scroll horizontal). */
export const Mobile: Story = {
  args: { simulateInitialLoadingMs: 0 },
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Reloj Cerámico Minimal', {}, { timeout: 4000 })).toBeInTheDocument()
    await expect((await canvas.findAllByRole('button', { name: /view reloj/i })).length).toBeGreaterThan(0)
  },
}

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('table', { name: /loading products table/i })).toBeInTheDocument()
    await expect(
      await canvas.findByRole('table', { name: /backoffice products table/i }, { timeout: 4000 }),
    ).toBeInTheDocument()
    await expect(canvas.getByText('Reloj Cerámico Minimal')).toBeInTheDocument()
    await expect(canvas.getByText(/showing/i)).toHaveTextContent(/3/)
    await expect(canvas.getByText(/showing/i)).toHaveTextContent(/142/)
    await expect(canvas.getByRole('button', { name: /^refresh$/i })).toBeInTheDocument()
    await expect(canvas.getByRole('combobox', { name: /^status$/i })).toBeInTheDocument()

    await selectProductStatusFilter(canvasElement, canvas, /^active$/i)
    await expect(canvas.getByText('Reloj Cerámico Minimal')).toBeInTheDocument()
    await expect(canvas.queryByText('Bolso Cuero Orgánico')).not.toBeInTheDocument()

    await selectProductStatusFilter(canvasElement, canvas, /^disabled$/i)
    await expect(canvas.queryByText('Reloj Cerámico Minimal')).not.toBeInTheDocument()
    await expect(canvas.getByText('Bolso Cuero Orgánico')).toBeInTheDocument()
    await expect(canvas.getByText('Escultura “Viento”')).toBeInTheDocument()
    await expect(canvas.queryByText('Novela sin ejemplares')).not.toBeInTheDocument()

    await selectProductStatusFilter(canvasElement, canvas, /out of stock/i)
    await expect(canvas.queryByText('Bolso Cuero Orgánico')).not.toBeInTheDocument()
    await expect(
      await canvas.findByText('Novela sin ejemplares', {}, { timeout: 4000 }),
    ).toBeInTheDocument()
  },
}

export const BusquedaSinResultados: Story = {
  args: { simulateInitialLoadingMs: 0 },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.type(await canvas.findByRole('searchbox', { name: /search products by title/i }), 'xyz-no-match')
    await waitFor(
      () => {
        expect(canvas.getByText(/no products match your search/i)).toBeInTheDocument()
      },
      { timeout: 4000 },
    )
    await userEvent.click(canvas.getAllByRole('button', { name: /clear search/i })[0]!)
    await expect(await canvas.findByText('Reloj Cerámico Minimal')).toBeInTheDocument()
  },
}

export const FiltroVacioYLimpieza: Story = {
  args: {
    rows: [adminProductsDirectoryRows[0]],
    totalCount: 1,
    simulateInitialLoadingMs: 0,
  },
  play: async ({ canvas, canvasElement }) => {
    await selectProductStatusFilter(canvasElement, canvas, /^disabled$/i)
    await expect(await canvas.findByText(/no products match this filter/i)).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /clear filters/i }))
    await expect(await canvas.findByText('Reloj Cerámico Minimal')).toBeInTheDocument()
  },
}
