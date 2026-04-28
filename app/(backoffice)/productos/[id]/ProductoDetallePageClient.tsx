'use client'

import { useMemo, useState } from 'react'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'

import type { ProductDetailDraft } from '@/app/components/product-detail'
import {
  ProductDetailHeader,
  ProductMediaGallery,
  ProductPricingCard,
  ProductShippingConfigCard,
  ProductStoryCard,
  UnsavedChangesBar,
} from '@/app/components/product-detail'

export function ProductoDetallePageClient({ initialDraft }: { initialDraft: ProductDetailDraft }) {
  const pristine = useMemo(() => initialDraft, [initialDraft])

  const [draft, setDraft] = useState<ProductDetailDraft>(pristine)
  const [editing, setEditing] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  return (
    <Box sx={{ flex: 1, overflow: 'auto', px: { xs: 2, sm: 3 }, pb: 10, width: '100%' }}>
      <Stack spacing={3} sx={{ pt: 2 }}>
        <ProductDetailHeader
          productName={draft.name}
          status={draft.status}
          featured={draft.featured}
          editing={editing}
          onBack={() => window.location.assign('/productos')}
          onToggleEditing={() => setEditing((v) => !v)}
        />

        <Stack spacing={2.5} direction={{ xs: 'column', lg: 'row' }} alignItems="flex-start">
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <ProductMediaGallery images={draft.media.images} editable={editing} />
          </Box>

          <Stack spacing={2.5} sx={{ width: { xs: '100%', lg: 420 }, flex: '0 0 auto' }}>
            <ProductPricingCard
              priceArs={draft.pricing.priceArs}
              unitCostArs={draft.pricing.unitCostArs}
              editable={editing}
              onChange={(next) => {
                setDraft((prev) => ({ ...prev, pricing: { ...prev.pricing, ...next } }))
                setDirty(true)
              }}
            />
            <ProductShippingConfigCard
              freeShipping={draft.shipping.freeShipping}
              showroomPickup={draft.shipping.showroomPickup}
              editable={editing}
              onChange={(next) => {
                setDraft((prev) => ({ ...prev, shipping: { ...prev.shipping, ...next } }))
                setDirty(true)
              }}
            />
          </Stack>
        </Stack>

        <ProductStoryCard
          curatedDescription={draft.story.curatedDescription}
          editable={editing}
          onChange={(next) => {
            setDraft((prev) => ({ ...prev, story: { ...prev.story, ...next } }))
            setDirty(true)
          }}
        />
      </Stack>

      <UnsavedChangesBar
        open={editing && dirty}
        saving={saving}
        onDiscard={() => {
          setDraft(pristine)
          setDirty(false)
        }}
        onSave={() => {
          setSaving(true)
          window.setTimeout(() => {
            setSaving(false)
            setDirty(false)
            setEditing(false)
          }, 700)
        }}
      />
    </Box>
  )
}

