'use client'

import { useCallback, useState } from 'react'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'

import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'

import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import { PRODUCTS_DIRECTORY_DEFAULT_ENDPOINT, ProductsDirectory } from '@/app/components/table/product-table/ProductsDirectory'
import { ProductAdminModerationDialog, type ProductAdminModerationMode } from '@/app/components/table/product-table/ProductAdminModerationDialog'
import { putAdminProductCatalogAdminStatus } from '@/app/lib/admin-product-catalog-moderation'
import { useTranslations } from '@/app/i18n/use-translations'
import { adminQueryKeys } from '@/app/lib/query/query-keys'

type ModerationState =
  | { open: false }
  | { open: true; product: AdminProductRow; mode: ProductAdminModerationMode }

export function ProductosPageClient() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslations()

  const [moderation, setModeration] = useState<ModerationState>({ open: false })
  const [snackbar, setSnackbar] = useState<{ open: boolean; severity: 'success' | 'error'; message: string }>({
    open: false,
    severity: 'success',
    message: '',
  })

  const closeModeration = useCallback(() => {
    setModeration((s) => (s.open ? { open: false } : s))
  }, [])

  const moderationMutation = useMutation({
    mutationFn: async ({ productId, adminStatus }: { productId: string; adminStatus: 'allowed' | 'blocked' }) => {
      await putAdminProductCatalogAdminStatus(productId, adminStatus)
    },
    onSuccess: async (_, { productId }) => {
      closeModeration()
      setSnackbar({
        open: true,
        severity: 'success',
        message: t('products.feedback.adminStatusUpdated'),
      })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.productDetail(productId) })
    },
    onError: (e: unknown) => {
      const message = e instanceof Error ? e.message : t('products.feedback.productUpdateFailed')
      setSnackbar({ open: true, severity: 'error', message })
    },
  })

  const onSecondaryActionClick = useCallback(
    (product: AdminProductRow) => {
      if (product.secondaryAction === 'approve') {
        setModeration({ open: true, product, mode: 'approve' })
        return
      }
      if (product.secondaryAction === 'disable') {
        setModeration({ open: true, product, mode: 'block' })
      }
    },
    [],
  )

  const confirmModeration = useCallback(() => {
    if (!moderation.open) return
    const adminStatus = moderation.mode === 'block' ? 'blocked' : 'allowed'
    moderationMutation.mutate({ productId: moderation.product.id, adminStatus })
  }, [moderation, moderationMutation])

  return (
    <>
      <ProductsDirectory
        listEndpoint={PRODUCTS_DIRECTORY_DEFAULT_ENDPOINT}
        onViewProduct={(p) => {
          router.push(`/productos/${encodeURIComponent(p.id)}`)
        }}
        onSecondaryActionClick={onSecondaryActionClick}
      />

      {moderation.open ? (
        <ProductAdminModerationDialog
          open
          productName={moderation.product.name}
          mode={moderation.mode}
          loading={moderationMutation.isPending}
          onClose={closeModeration}
          onConfirm={confirmModeration}
        />
      ) : null}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  )
}
