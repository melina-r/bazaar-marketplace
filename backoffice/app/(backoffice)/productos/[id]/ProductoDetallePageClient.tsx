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
  ProductDetailSidebar,
  ProductMediaGallery,
  UnsavedChangesBar,
} from '@/app/components/product-detail'
import { applyProductAdminStateChange } from '@/app/components/product-detail/product-admin-state'
import { ProductStatusHistorySection } from '@/app/components/product-detail/ProductStatusHistorySection'
import {
  UserAdminModerationDialog,
  type UserAdminModerationMode,
} from '@/app/components/table/user-table/UserAdminModerationDialog'
import { bffFetch } from '@/app/lib/api/fetch'
import { setAdminUserProfileAdminStatus } from '@/app/lib/admin-user-profile-moderation'
import {
  draftToAdminUpdateProductRequest,
  MISSING_PUT_BASELINE_ERROR,
  parseAdminProductResponseJson,
} from '@/app/lib/admin-product-detail-gateway'
import { useTranslations } from '@/app/i18n/use-translations'
import { bffAdminProductDetailPath } from '@/app/lib/query/bff-paths'
import { adminQueryKeys } from '@/app/lib/query/query-keys'
import {
  isProductSellerIdPresent,
  resolveSellerProfileModerationTarget,
  type SellerProfileSummary,
} from '@/app/lib/products/product-seller-profiles'
import { useSellerProfile } from '@/app/lib/query/use-seller-profiles-lookup'

export type ProductoDetallePageClientProps = {
  productId: string
}

export type SaveFeedbackPayload = {
  severity: 'success' | 'error'
  message: string
}

async function loadProductDetailDraft(
  productId: string,
  t: (key: import('@/app/i18n/messages/types').TranslationKey, params?: Record<string, string | number>) => string,
): Promise<ProductDetailDraft> {
  const res = await bffFetch(bffAdminProductDetailPath(productId), { cache: 'no-store' })
  if (!res.ok) {
    throw new Error(t('products.feedback.productLoadFailed', { status: res.status }))
  }
  const json: unknown = await res.json()
  const draft = parseAdminProductResponseJson(json)
  if (!draft) {
    throw new Error(t('products.feedback.productParseFailed'))
  }
  return draft
}

type ProductoDetalleLoadedProps = {
  productId: string
  initialDraft: ProductDetailDraft
  notifySaveResult: (payload: SaveFeedbackPayload) => void
}

type SellerModerationState =
  | { open: false }
  | { open: true; profile: SellerProfileSummary; mode: UserAdminModerationMode }

function ProductoDetalleLoaded({ productId, initialDraft, notifySaveResult }: ProductoDetalleLoadedProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslations()
  const pristine = useMemo(() => initialDraft, [initialDraft])

  const [draft, setDraft] = useState<ProductDetailDraft>(pristine)
  const [editing, setEditing] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [sellerModeration, setSellerModeration] = useState<SellerModerationState>({ open: false })

  const sellerProfileQuery = useSellerProfile(draft.sellerId)

  const sellerModerationTarget = useMemo(
    () => resolveSellerProfileModerationTarget(sellerProfileQuery.data),
    [sellerProfileQuery.data],
  )

  const sellerModerationMutation = useMutation({
    mutationFn: async ({
      userProfileId,
      userId,
      target,
    }: {
      userProfileId: number
      userId: string
      target: 'allowed' | 'blocked'
    }) => {
      await setAdminUserProfileAdminStatus(userProfileId, userId, target)
    },
    onSuccess: async (_, variables) => {
      setSellerModeration({ open: false })
      notifySaveResult({
        severity: 'success',
        message:
          variables.target === 'blocked'
            ? t('users.feedback.blocked')
            : t('users.feedback.unblocked'),
      })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'user-profiles'] })
      if (draft.sellerId?.trim()) {
        await queryClient.invalidateQueries({
          queryKey: adminQueryKeys.sellerProfileResolved(draft.sellerId.trim()),
        })
      }
    },
    onError: (e: unknown) => {
      notifySaveResult({
        severity: 'error',
        message:
          e instanceof Error && e.message
            ? e.message
            : t('users.feedback.updateFailed'),
      })
    },
  })

  const openSellerModeration = useCallback(() => {
    const profile = sellerProfileQuery.data
    if (!profile || !resolveSellerProfileModerationTarget(profile)) {
      notifySaveResult({
        severity: 'error',
        message: t('products.detail.seller.moderation.feedback.missingSellerUid'),
      })
      return
    }
    const mode: UserAdminModerationMode = profile.adminStatus === 'blocked' ? 'activate' : 'block'
    setSellerModeration({ open: true, profile, mode })
  }, [notifySaveResult, sellerProfileQuery.data, t])

  const confirmSellerModeration = useCallback(() => {
    if (!sellerModeration.open) return
    const target = sellerModeration.mode === 'block' ? 'blocked' : 'allowed'
    const moderationTarget = resolveSellerProfileModerationTarget(sellerModeration.profile)
    if (!moderationTarget) return
    sellerModerationMutation.mutate({
      userProfileId: moderationTarget.userProfileId,
      userId: moderationTarget.userId,
      target,
    })
  }, [sellerModeration, sellerModerationMutation])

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
        message: t('products.feedback.productUpdated'),
      })
      const next = parseAdminProductResponseJson(json)
      if (next) {
        queryClient.setQueryData(adminQueryKeys.productDetail(productId), next)
      }
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
    },
    onError: (e: unknown) => {
      let message = t('products.feedback.productSaveFailed')
      if (e instanceof Error) {
        message = e.message === MISSING_PUT_BASELINE_ERROR ? t('products.errors.missingPutBaseline') : e.message
      }
      notifySaveResult({ severity: 'error', message })
    },
  })

  const onAdminStateChange = useCallback((next: Parameters<typeof applyProductAdminStateChange>[1]) => {
    setDraft((prev) => applyProductAdminStateChange(prev, next))
    setDirty(true)
  }, [])

  return (
    <Box sx={{ flex: 1, overflow: 'auto', px: { xs: 2, sm: 3 }, pb: 12, width: '100%' }}>
      <Stack spacing={3} sx={{ pt: 2, maxWidth: 1200, mx: 'auto', width: '100%' }}>
        <ProductDetailHeader
          productName={draft.name}
          description={draft.story.curatedDescription}
          categoryKey={draft.categoryKey}
          createdAt={draft.createdAt}
          updatedAt={draft.updatedAt}
          editing={editing}
          onBack={() => router.push('/productos')}
          onToggleEditing={() => setEditing((v) => !v)}
          onDescriptionChange={(curatedDescription) => {
            setDraft((prev) => ({ ...prev, story: { ...prev.story, curatedDescription } }))
            setDirty(true)
          }}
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
              onAdminStateChange,
            }}
            seller={{
              sellerId: draft.sellerId,
              profile: sellerProfileQuery.data,
              loading: sellerProfileQuery.isFetching && isProductSellerIdPresent(draft.sellerId),
              loadError: sellerProfileQuery.isError,
              onModerationAction: isProductSellerIdPresent(draft.sellerId) ? openSellerModeration : undefined,
              moderationLoading: sellerModerationMutation.isPending,
              moderationDisabled: !sellerModerationTarget || sellerProfileQuery.isFetching,
            }}
            pricing={{
              priceArs: draft.pricing.priceArs,
              editable: editing,
              onChange: (next) => {
                setDraft((prev) => ({ ...prev, pricing: { ...prev.pricing, ...next } }))
                setDirty(true)
              },
            }}
            />
          </Box>
        </Box>

        <ProductStatusHistorySection productId={productId} />
      </Stack>

      {sellerModeration.open ? (
        <UserAdminModerationDialog
          open
          userFullName={sellerModeration.profile.displayName}
          mode={sellerModeration.mode}
          loading={sellerModerationMutation.isPending}
          onClose={() => setSellerModeration({ open: false })}
          onConfirm={confirmSellerModeration}
        />
      ) : null}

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
  const { t } = useTranslations()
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
    queryFn: () => loadProductDetailDraft(productId, t),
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
    const message = error instanceof Error ? error.message : t('common.unknownError')
    return (
      <>
        <Box sx={{ px: { xs: 2, sm: 3 }, py: 3 }}>
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => void refetch()}>
                {t('products.feedback.retry')}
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
