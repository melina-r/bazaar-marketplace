'use client'

import { useCallback, useMemo, useState } from 'react'

import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Snackbar from '@mui/material/Snackbar'
import Stack from '@mui/material/Stack'

import { SessionLoadingSplash } from '@/app/components/auth/SessionLoadingSplash'
import type { ProductDetailDraft } from '@/app/components/product-detail'
import {
  ProductDetailHeader,
  ProductMediaGallery,
  ProductPricingCard,
  ProductStoryCard,
  UnsavedChangesBar,
} from '@/app/components/product-detail'
import { bffFetch } from '@/app/lib/api/fetch'
import {
  draftToAdminUpdateProductRequest,
  parseAdminProductResponseJson,
} from '@/app/lib/admin-product-detail-gateway'
import { bffAdminProductDetailPath } from '@/app/lib/query/bff-paths'
import { adminQueryKeys } from '@/app/lib/query/query-keys'

export type ProductoDetallePageClientProps = {
  productId: string
}

export type SaveFeedbackPayload = {
  severity: 'success' | 'error'
  message: string
}

async function loadProductDetailDraft(productId: string): Promise<ProductDetailDraft> {
  const res = await bffFetch(bffAdminProductDetailPath(productId), { cache: 'no-store' })
  if (!res.ok) {
    throw new Error(`No se pudo cargar el producto (${res.status}).`)
  }
  const json: unknown = await res.json()
  const draft = parseAdminProductResponseJson(json)
  if (!draft) {
    throw new Error(
      'El servidor devolvió un producto en un formato no reconocido. Revisá que el gateway exponga `AdminProductResponseDto`.',
    )
  }
  return draft
}

type ProductoDetalleLoadedProps = {
  productId: string
  initialDraft: ProductDetailDraft
  /** Fuera del hijo que se remonta al guardar (`dataUpdatedAt`), para que el toast no se pierda. */
  notifySaveResult: (payload: SaveFeedbackPayload) => void
}

function ProductoDetalleLoaded({ productId, initialDraft, notifySaveResult }: ProductoDetalleLoadedProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const pristine = useMemo(() => initialDraft, [initialDraft])

  const [draft, setDraft] = useState<ProductDetailDraft>(pristine)
  const [editing, setEditing] = useState(false)
  const [dirty, setDirty] = useState(false)

  const saveMutation = useMutation({
    mutationFn: async (toSave: ProductDetailDraft) => {
      const body = draftToAdminUpdateProductRequest(toSave)
      const res = await bffFetch(bffAdminProductDetailPath(productId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        let detail = `HTTP ${res.status}`
        try {
          const errJson = (await res.json()) as { message?: string; detail?: string; title?: string }
          if (typeof errJson?.detail === 'string' && errJson.detail.trim()) detail = errJson.detail
          else if (typeof errJson?.message === 'string' && errJson.message.trim()) detail = errJson.message
          else if (typeof errJson?.title === 'string' && errJson.title.trim()) detail = errJson.title
        } catch {
          /* cuerpo no JSON */
        }
        throw new Error(detail)
      }
      return (await res.json()) as unknown
    },
    onSuccess: (json) => {
      notifySaveResult({
        severity: 'success',
        message: 'Producto actualizado correctamente.',
      })
      const next = parseAdminProductResponseJson(json)
      if (next) {
        queryClient.setQueryData(adminQueryKeys.productDetail(productId), next)
      }
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
    },
    onError: (e: unknown) => {
      const message = e instanceof Error ? e.message : 'No se pudo guardar el producto.'
      notifySaveResult({ severity: 'error', message })
    },
  })

  return (
    <Box sx={{ flex: 1, overflow: 'auto', px: { xs: 2, sm: 3 }, pb: 10, width: '100%' }}>
      <Stack spacing={3} sx={{ pt: 2 }}>
        <ProductDetailHeader
          productName={draft.name}
          stock={draft.stock}
          sellerPublicationStatus={draft.sellerPublicationStatus}
          featured={draft.featured}
          sellerId={draft.sellerId}
          categoryLabel={draft.categoryLabel}
          adminStatus={draft.adminStatus}
          createdAt={draft.createdAt}
          updatedAt={draft.updatedAt}
          editing={editing}
          onBack={() => router.push('/productos')}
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
        saving={saveMutation.isPending}
        onDiscard={() => {
          setDraft(pristine)
          setDirty(false)
        }}
        onSave={() => {
          void saveMutation.mutateAsync(draft)
        }}
      />
    </Box>
  )
}

export function ProductoDetallePageClient({ productId }: ProductoDetallePageClientProps) {
  const [toast, setToast] = useState<{
    open: boolean
    severity: 'success' | 'error'
    message: string
  }>({ open: false, severity: 'success', message: '' })

  const closeToast = useCallback(() => setToast((t) => ({ ...t, open: false })), [])

  const notifySaveResult = useCallback((payload: SaveFeedbackPayload) => {
    setToast({ open: true, severity: payload.severity, message: payload.message })
  }, [])

  const { data, isPending, isError, error, refetch, dataUpdatedAt } = useQuery({
    queryKey: adminQueryKeys.productDetail(productId),
    queryFn: () => loadProductDetailDraft(productId),
    retry: false,
  })

  const snackbar = (
    <Snackbar
      open={toast.open}
      autoHideDuration={toast.severity === 'success' ? 5000 : 8000}
      onClose={(_, reason) => {
        if (reason === 'clickaway') return
        closeToast()
      }}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert
        onClose={closeToast}
        severity={toast.severity}
        variant="filled"
        elevation={6}
        sx={{ minWidth: { xs: 'min(92vw, 360px)', sm: 360 }, alignItems: 'center' }}
      >
        {toast.message}
      </Alert>
    </Snackbar>
  )

  if (isPending) {
    return (
      <>
        <SessionLoadingSplash variant="panel" />
        {snackbar}
      </>
    )
  }

  if (isError || !data) {
    const message = error instanceof Error ? error.message : 'Error desconocido'
    return (
      <>
        <Box sx={{ px: { xs: 2, sm: 3 }, py: 3 }}>
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => void refetch()}>
                Reintentar
              </Button>
            }
          >
            {message}
          </Alert>
        </Box>
        {snackbar}
      </>
    )
  }

  return (
    <>
      <ProductoDetalleLoaded
        key={`${productId}-${dataUpdatedAt}`}
        productId={productId}
        initialDraft={data}
        notifySaveResult={notifySaveResult}
      />
      {snackbar}
    </>
  )
}
