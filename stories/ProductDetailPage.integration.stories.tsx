import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'

import { AdminShell } from '@/app/components/AdminShell'
import { DashboardHeader } from '@/app/components/DashboardHeader'
import { Sidebar } from '@/app/components/Sidebar'
import type { ProductDetailDraft } from '@/app/components/product-detail'
import {
  ProductDetailHeader,
  ProductDetailSidebar,
  ProductMediaGallery,
  UnsavedChangesBar,
} from '@/app/components/product-detail'
import { applyProductAdminStateChange } from '@/app/components/product-detail/product-admin-state'

function ProductDetailPageComposition() {
  const now = new Date().toISOString()
  const initial: ProductDetailDraft = {
    id: 'p-terracotta-tote',
    name: 'Artisan Terracotta Tote',
    status: 'in_stock',
    stock: 12,
    sellerPublicationStatus: 'active',
    createdAt: now,
    updatedAt: now,
    featured: true,
    adminStatus: 'allowed',
    categoryLabel: 'Moda',
    sellerId: '101',
    media: {
      images: [
        { id: 'i1', src: 'https://picsum.photos/seed/tote-main/1400/1000', alt: 'Bolso terracota — principal' },
        { id: 'i2', src: 'https://picsum.photos/seed/tote-zoom/1400/1000', alt: 'Bolso terracota — detalle' },
      ],
    },
    pricing: { priceArs: 14500 },
    story: {
      curatedDescription:
        'Inspirado en los tonos tierra de los Valles Calchaquíes, este tote combina la resistencia del lienzo de algodón con un tejido artesanal único.',
    },
    putBaseline: {
      category: 'fashion',
      stock: 12,
      sellerStatus: 'active',
      adminStatus: 'allowed',
    },
  }

  const [draft, setDraft] = React.useState<ProductDetailDraft>(initial)
  const [saving, setSaving] = React.useState(false)
  const [dirty, setDirty] = React.useState(false)
  const [editing, setEditing] = React.useState(false)

  const markDirty = React.useCallback(<T,>(next: T, apply: (v: T) => void) => {
    apply(next)
    setDirty(true)
  }, [])

  const onSave = React.useCallback(() => {
    setSaving(true)
    window.setTimeout(() => {
      setSaving(false)
      setDirty(false)
    }, 600)
  }, [])

  return (
    <AdminShell sidebar={<Sidebar activeItem="products" onNavigate={fn()} />}>
      <DashboardHeader
        onNotificationsClick={fn()}
        onMarkAllNotificationsRead={fn()}
        onViewAllNotifications={fn()}
        onNotificationItemClick={fn()}
        onProfileClick={fn()}
        onSettingsClick={fn()}
        onLogoutClick={fn()}
      />

      <Box sx={{ flex: 1, overflow: 'auto', px: { xs: 2, sm: 3 }, pb: 10, width: '100%' }}>
        <Stack spacing={3} sx={{ pt: 2, maxWidth: 1200, mx: 'auto', width: '100%' }}>
          <ProductDetailHeader
            productName={draft.name}
            description={draft.story.curatedDescription}
            categoryLabel={draft.categoryLabel}
            createdAt={draft.createdAt}
            updatedAt={draft.updatedAt}
            editing={editing}
            onBack={fn()}
            onToggleEditing={() => setEditing((v) => !v)}
            onDescriptionChange={(curatedDescription) =>
              markDirty(curatedDescription, (v) => setDraft((d) => ({ ...d, story: { curatedDescription: v } })))
            }
          />

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.1fr) minmax(300px, 380px)' },
              gap: { xs: 2.5, lg: 3 },
              alignItems: { xs: 'start', lg: 'stretch' },
            }}
          >
            <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', height: { lg: '100%' } }}>
              <ProductMediaGallery images={draft.media.images} />
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', height: { lg: '100%' }, minWidth: 0 }}>
              <ProductDetailSidebar
              status={{
                stock: draft.stock,
                sellerPublicationStatus: draft.sellerPublicationStatus,
                adminStatus: draft.adminStatus,
                featured: draft.featured,
                editing,
                onAdminStateChange: (next) =>
                  markDirty(next, (v) => setDraft((d) => applyProductAdminStateChange(d, v))),
              }}
              seller={{
                sellerId: draft.sellerId,
                profile: {
                  displayName: 'Laura Mitre',
                  profileId: 101,
                  username: 'laura.mitre',
                  email: 'laura.mitre@bazaar.test',
                  avatarUrl: 'https://picsum.photos/seed/laura/128/128',
                  location: 'CABA, AR',
                  dni: '30123456',
                  memberSince: '2023-10-12T12:00:00.000Z',
                  adminStatus: 'allowed',
                },
              }}
              pricing={{
                priceArs: draft.pricing.priceArs,
                editable: editing,
                onChange: (next) =>
                  markDirty(next, (v) => setDraft((d) => ({ ...d, pricing: { ...d.pricing, ...v } }))),
              }}
              />
            </Box>
          </Box>
        </Stack>
      </Box>

      <UnsavedChangesBar
        open={editing && dirty}
        saving={saving}
        onDiscard={() => {
          setDraft(initial)
          setDirty(false)
        }}
        onSave={onSave}
      />
    </AdminShell>
  )
}

import React from 'react'

const meta = {
  title: 'Bazaar/Pages/Producto (detalle) (integración)',
  component: ProductDetailPageComposition,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ProductDetailPageComposition>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const doc = within(canvasElement.ownerDocument.body)

    await expect(canvas.getByRole('heading', { level: 1, name: /artisan terracotta tote/i })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /editar producto/i })).toBeInTheDocument()
    await expect(canvas.getByText(/inspirado en los tonos tierra/i)).toBeInTheDocument()

    await userEvent.click(canvas.getByRole('button', { name: /editar producto/i }))
    await expect(canvas.getByLabelText(/descripción del producto/i)).toBeInTheDocument()
    await expect(canvas.getByLabelText(/stock en unidades/i)).toBeInTheDocument()

    await userEvent.clear(canvas.getByLabelText(/stock en unidades/i))
    await userEvent.type(canvas.getByLabelText(/stock en unidades/i), '0')

    await userEvent.type(canvas.getByLabelText(/descripción del producto/i), ' +1')
    const bar = await doc.findByRole('region', { name: /cambios sin guardar/i })
    await expect(bar).toBeInTheDocument()

    const barScope = within(bar)
    await userEvent.click(barScope.getByRole('button', { name: /^guardar cambios$/i }))
    await expect(await barScope.findByRole('button', { name: /guardando/i })).toBeInTheDocument()
  },
}
