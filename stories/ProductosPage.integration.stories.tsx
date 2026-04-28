import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { AdminShell } from '@/app/components/AdminShell'
import { DashboardHeader } from '@/app/components/DashboardHeader'
import { Sidebar } from '@/app/components/Sidebar'
import { ProductsDirectory } from '@/app/components/table/product-table/ProductsDirectory'
import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'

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

function ProductosPageComposition() {
  return (
    <AdminShell
      sidebar={
        <Sidebar
          activeItem="products"
          onNavigate={fn()}
          onCollapsedChange={fn()}
        />
      }
    >
      <DashboardHeader
        searchPlaceholder="Buscar productos…"
        userName="Curador Senior"
        userRole="Admin · Panel"
        onSearchChange={fn()}
        onNotificationsClick={fn()}
        onMarkAllNotificationsRead={fn()}
        onViewAllNotifications={fn()}
        onNotificationItemClick={fn()}
        onProfileClick={fn()}
        onSettingsClick={fn()}
        onLogoutClick={fn()}
      />

      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          px: { xs: 2, sm: 3 },
          pb: 3,
          width: '100%',
        }}
      >
        <ProductsDirectory
          rows={rows}
          totalCount={142}
          pageSize={3}
          simulateInitialLoadingMs={1600}
          simulateRefreshLoadingMs={1200}
          onViewProduct={fn()}
          onSecondaryActionClick={fn()}
        />
      </Box>
    </AdminShell>
  )
}

const meta = {
  title: 'Bazaar/Pages/Productos (integración)',
  component: ProductosPageComposition,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof ProductosPageComposition>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const doc = within(canvasElement.ownerDocument.body)

    await expect(canvas.getByRole('button', { name: /^productos$/i })).toHaveAttribute('aria-current', 'page')

    await expect(canvas.getByRole('textbox', { name: /buscar en el panel/i })).toHaveAttribute(
      'placeholder',
      'Buscar productos…',
    )

    await userEvent.click(canvas.getByRole('button', { name: /notificaciones/i }))
    await expect(await doc.findByRole('heading', { name: /^notificaciones$/i })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')

    await userEvent.click(canvas.getByRole('button', { name: /cambiar tema/i }))
    await expect(await doc.findByRole('menu', { name: /selector de tema/i })).toBeInTheDocument()
    await userEvent.click(doc.getByRole('menuitem', { name: /midnight indigo/i }))

    await expect(canvas.getByRole('table', { name: /cargando tabla de productos/i })).toBeInTheDocument()

    const table = await canvas.findByRole('table', { name: /tabla de productos del backoffice/i }, { timeout: 4000 })
    await expect(table).toBeInTheDocument()
    await expect(canvas.getByText('Reloj Cerámico Minimal')).toBeInTheDocument()
    await expect(canvas.getByText(/mostrando/i)).toHaveTextContent(/3/)
    await expect(canvas.getByText(/mostrando/i)).toHaveTextContent(/142/)

    await userEvent.click(canvas.getByRole('button', { name: /^actualizar$/i }))
  },
}

