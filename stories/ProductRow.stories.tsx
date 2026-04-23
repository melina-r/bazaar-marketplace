import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent } from 'storybook/test'

import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableContainer from '@mui/material/TableContainer'

import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import { ProductRow } from '@/app/components/table/product-table/ui/ProductRow'

const sample: AdminProductRow = {
  id: 'p1',
  name: 'Reloj Cerámico Minimal',
  category: 'Accesorios',
  sellerName: 'Luna Design',
  priceCents: 1250000,
  currency: 'ARS',
  status: 'active',
  secondaryAction: 'disable',
}

const meta = {
  title: 'Bazaar/ProductRow',
  component: ProductRow,
  parameters: { layout: 'padded' },
  args: {
    product: sample,
    onViewProduct: fn(),
    onSecondaryActionClick: fn(),
  },
  decorators: [
    (Story) => {
      return (
        <TableContainer
          component={Paper}
          elevation={0}
          sx={{
            bgcolor: 'background.default',
            border: 0,
            boxShadow: 'none',
          }}
        >
          <Table
            size="medium"
            aria-label="Row de producto"
            sx={{
              borderCollapse: 'separate',
              borderSpacing: 0,
            }}
          >
            <TableBody>
              <Story />
            </TableBody>
          </Table>
        </TableContainer>
      )
    },
  ],
} satisfies Meta<typeof ProductRow>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvas }) => {
    await expect(canvas.getByText('Reloj Cerámico Minimal')).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /ver reloj cerámico minimal/i }))
    await expect(args.onViewProduct).toHaveBeenCalled()

    await userEvent.click(canvas.getByRole('button', { name: /acción secundaria/i }))
    await expect(args.onSecondaryActionClick).toHaveBeenCalled()
  },
}

export const Pausado: Story = {
  args: {
    product: {
      ...sample,
      id: 'p2',
      name: 'Bolso Cuero Orgánico',
      category: 'Moda',
      sellerName: 'Santi Art',
      priceCents: 4500000,
      status: 'disabled_by_admin',
      secondaryAction: 'approve',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/deshabilitado/i)).toBeInTheDocument()
  },
}

export const SinStock: Story = {
  args: {
    product: {
      ...sample,
      id: 'p3',
      name: 'Escultura “Viento”',
      category: 'Arte',
      sellerName: 'Gero Galería',
      priceCents: 11000000,
      status: 'disabled_by_seller',
      secondaryAction: 'disable',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/por vendedor/i)).toBeInTheDocument()
  },
}

export const DatosIncompletos: Story = {
  args: {
    product: {
      id: 'p4',
      name: 'Producto sin datos',
      status: 'active',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Producto sin datos')).toBeInTheDocument()
    await expect(canvas.getAllByText('—').length).toBeGreaterThanOrEqual(1)
  },
}

export const PrecioInvalido: Story = {
  args: {
    product: {
      ...sample,
      id: 'p5',
      name: 'Producto con precio inválido',
      priceCents: Number.NaN,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Producto con precio inválido')).toBeInTheDocument()
    await expect(canvas.getAllByText('—').length).toBeGreaterThanOrEqual(1)
  },
}

export const SinHandlers: Story = {
  args: {
    onViewProduct: undefined,
    onSecondaryActionClick: undefined,
  },
  play: async ({ canvas }) => {
    // Cubre las ramas de optional chaining (handlers ausentes).
    await userEvent.click(canvas.getByRole('button', { name: /ver reloj cerámico minimal/i }))
    await userEvent.click(canvas.getByRole('button', { name: /acción secundaria/i }))
  },
}

export const VendedorUnaPalabra: Story = {
  args: {
    product: { ...sample, id: 'p6', sellerName: 'Luna' },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Luna')).toBeInTheDocument()
  },
}

export const NombreVacio: Story = {
  args: {
    product: { ...sample, id: 'p7', name: '   ', category: undefined },
  },
  play: async ({ canvas }) => {
    // Cubre el fallback de inicial "?" cuando el nombre viene vacío/espacios.
    await expect(canvas.getAllByText('?').length).toBeGreaterThanOrEqual(1)
  },
}

