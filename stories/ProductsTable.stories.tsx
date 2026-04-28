import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent } from 'storybook/test'

import Box from '@mui/material/Box'

import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import {
  ProductsDirectory,
  type ProductsDirectoryStaticProps,
} from '@/app/components/table/product-table/ProductsDirectory'

function ProductsDirectoryStaticDemo(props: ProductsDirectoryStaticProps) {
  return <ProductsDirectory {...props} />
}

const rows: AdminProductRow[] = [
  {
    id: 'p1',
    name: 'Reloj Cerámico Minimal',
    category: 'Accesorios',
    sellerName: 'Luna Design',
    priceCents: 1250000,
    currency: 'ARS',
    status: 'active',
    secondaryAction: 'disable',
  },
  {
    id: 'p2',
    name: 'Bolso Cuero Orgánico',
    category: 'Moda',
    sellerName: 'Santi Art',
    priceCents: 4500000,
    currency: 'ARS',
    status: 'disabled_by_admin',
    secondaryAction: 'approve',
  },
  {
    id: 'p3',
    name: 'Escultura “Viento”',
    category: 'Arte',
    sellerName: 'Gero Galería',
    priceCents: 11000000,
    currency: 'ARS',
    status: 'disabled_by_seller',
    secondaryAction: 'disable',
  },
]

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

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('table', { name: /cargando tabla de productos/i })).toBeInTheDocument()
    await expect(
      await canvas.findByRole('table', { name: /tabla de productos del backoffice/i }, { timeout: 4000 }),
    ).toBeInTheDocument()
    await expect(canvas.getByText('Reloj Cerámico Minimal')).toBeInTheDocument()
    await expect(canvas.getByText(/mostrando/i)).toHaveTextContent(/3/)
    await expect(canvas.getByText(/mostrando/i)).toHaveTextContent(/142/)
    await expect(canvas.getByRole('button', { name: /actualizar/i })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /estado: todos/i })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /^activo$/i })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /^deshabilitado$/i })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /sin stock/i })).toBeInTheDocument()

    await userEvent.click(canvas.getByRole('button', { name: /^activo$/i }))
    await expect(canvas.getByText('Reloj Cerámico Minimal')).toBeInTheDocument()
    await expect(canvas.queryByText('Bolso Cuero Orgánico')).not.toBeInTheDocument()

    await userEvent.click(canvas.getByRole('button', { name: /^deshabilitado$/i }))
    await expect(canvas.queryByText('Reloj Cerámico Minimal')).not.toBeInTheDocument()
    await expect(canvas.getByText('Bolso Cuero Orgánico')).toBeInTheDocument()

    await userEvent.click(canvas.getByRole('button', { name: /sin stock/i }))
    await expect(canvas.getByText('Escultura “Viento”')).toBeInTheDocument()
  },
}

