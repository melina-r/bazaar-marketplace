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
  ProductMediaGallery,
  ProductPricingCard,
  ProductStoryCard,
  UnsavedChangesBar,
} from '@/app/components/product-detail'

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
    media: {
      images: [
        { id: 'i1', src: 'https://picsum.photos/seed/tote-main/1400/1000', alt: 'Bolso terracota — principal' },
        { id: 'i2', src: 'https://picsum.photos/seed/tote-zoom/1400/1000', alt: 'Bolso terracota — detalle' },
      ],
    },
    pricing: { priceArs: 14500, unitCostArs: 6200 },
    story: {
      curatedDescription:
        'Inspirado en los tonos tierra de los Valles Calchaquíes, este tote combina la resistencia del lienzo de algodón con un tejido artesanal único. Ideal para llevar la esencia del diseño argentino a todos lados.',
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
        onSearchChange={fn()}
        onNotificationsClick={fn()}
        onMarkAllNotificationsRead={fn()}
        onViewAllNotifications={fn()}
        onNotificationItemClick={fn()}
        onProfileClick={fn()}
        onSettingsClick={fn()}
        onLogoutClick={fn()}
      />

      <Box sx={{ flex: 1, overflow: 'auto', px: { xs: 2, sm: 3 }, pb: 10, width: '100%' }}>
        <Stack spacing={3} sx={{ pt: 2 }}>
          <ProductDetailHeader
            productName={draft.name}
            stock={draft.stock}
            sellerPublicationStatus={draft.sellerPublicationStatus}
            featured={draft.featured}
            adminStatus={draft.adminStatus}
            createdAt={draft.createdAt}
            updatedAt={draft.updatedAt}
            editing={editing}
            onBack={fn()}
            onToggleEditing={() => setEditing((v) => !v)}
          />

          <Stack spacing={2.5} direction={{ xs: 'column', lg: 'row' }} alignItems="flex-start">
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <ProductMediaGallery
                images={draft.media.images}
                editable={editing}
                onSelectFiles={() => setDirty(true)}
              />
            </Box>

            <Stack spacing={2.5} sx={{ width: { xs: '100%', lg: 420 }, flex: '0 0 auto' }}>
              <ProductPricingCard
                priceArs={draft.pricing.priceArs}
                unitCostArs={draft.pricing.unitCostArs}
                editable={editing}
                onChange={(next) =>
                  markDirty(next, (v) => setDraft((d) => ({ ...d, pricing: { ...d.pricing, ...v } })))
                }
              />
            </Stack>
          </Stack>

          <ProductStoryCard
            curatedDescription={draft.story.curatedDescription}
            editable={editing}
            onChange={(next) => markDirty(next, (v) => setDraft((d) => ({ ...d, story: v })))}
          />
        </Stack>
      </Box>

      <UnsavedChangesBar
        open={dirty}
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
    await expect(canvas.getByRole('button', { name: /editar campos/i })).toBeInTheDocument()
    await expect(canvas.getByLabelText(/descripción curada/i)).toBeDisabled()

    await userEvent.click(canvas.getByRole('button', { name: /editar campos/i }))
    await expect(canvas.getByLabelText(/descripción curada/i)).not.toBeDisabled()

    await userEvent.type(canvas.getByLabelText(/descripción curada/i), ' +1')
    const bar = await doc.findByRole('region', { name: /cambios sin guardar/i })
    await expect(bar).toBeInTheDocument()

    const barScope = within(bar)
    await userEvent.click(barScope.getByRole('button', { name: /^guardar cambios$/i }))
    await expect(await barScope.findByRole('button', { name: /guardando/i })).toBeInTheDocument()
  },
}
