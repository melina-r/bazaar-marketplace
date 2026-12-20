'use client'

import BlockOutlined from '@mui/icons-material/BlockOutlined'
import CheckCircleOutlineOutlined from '@mui/icons-material/CheckCircleOutlineOutlined'
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined'
import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { MobileRecordCard } from '@/app/components/table/MobileRecordCard'
import {
  formatMoney,
  initials,
  productStatusChip,
  type AdminProductRow,
  type ProductRowStatus,
} from '@/app/components/table/product-table/ui/ProductRow'
import { useTranslations } from '@/app/i18n/use-translations'
import { tintedAvatarColors } from '@/app/lib/ui/status-chip-colors'

export type ProductMobileCardProps = {
  product: AdminProductRow
  onViewProduct?: (product: AdminProductRow) => void
  onSecondaryActionClick?: (product: AdminProductRow) => void
}

export function ProductMobileCard({ product, onViewProduct, onSecondaryActionClick }: ProductMobileCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t, categoryLabel, intlLocale } = useTranslations()

  const statusLabels: Record<ProductRowStatus, string> = {
    active: t('products.table.rowStatus.active'),
    disabled_by_admin: t('products.table.rowStatus.disabledByAdmin'),
    paused_by_seller: t('products.table.rowStatus.pausedBySeller'),
    out_of_stock: t('products.table.rowStatus.outOfStock'),
  }
  const status = productStatusChip(theme, product.status, statusLabels[product.status])
  const categoryText = product.categoryKey ? categoryLabel(product.categoryKey) : null

  return (
    <MobileRecordCard
      header={
        <Stack direction="row" spacing={1.75} alignItems="center" sx={{ minWidth: 0 }}>
          <Avatar
            src={product.imageUrl}
            alt=""
            sx={{ width: 52, height: 52, borderRadius: 3, bgcolor: alpha(nc.primary, 0.12), color: 'primary.main', fontWeight: 800 }}
          >
            {(product.name.trim()[0] ?? '?').toUpperCase()}
          </Avatar>
          <Stack spacing={0.25} sx={{ minWidth: 0 }}>
            <Typography sx={{ fontFamily: theme.typography.subtitle1.fontFamily, fontWeight: 800, letterSpacing: '-0.02em' }}>
              {product.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
              {categoryText ? `${t('products.table.categoryPrefix')} ${categoryText}` : '—'}
            </Typography>
          </Stack>
        </Stack>
      }
      fields={[
        {
          label: t('products.table.columns.seller'),
          value: (
            <Stack direction="row" spacing={1} alignItems="center" justifyContent="flex-end" sx={{ minWidth: 0 }}>
              <Avatar
                src={product.sellerAvatarUrl}
                alt=""
                sx={{ width: 24, height: 24, fontSize: 11, fontWeight: 800, ...tintedAvatarColors(theme) }}
              >
                {initials(product.sellerName ?? product.sellerId)}
              </Avatar>
              <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                {product.sellerName ?? product.sellerId ?? '—'}
              </Typography>
            </Stack>
          ),
        },
        {
          label: t('products.table.columns.price'),
          value: (
            <Typography variant="body2" sx={{ fontWeight: 900, letterSpacing: '-0.02em' }}>
              {formatMoney(product.priceCents, product.currency, intlLocale)}
            </Typography>
          ),
        },
        { label: t('products.table.columns.status'), value: <Chip size="small" label={status.label} sx={status.sx} /> },
      ]}
      actions={
        <Stack direction="row" spacing={1}>
          <Button
            type="button"
            fullWidth
            variant="outlined"
            startIcon={<VisibilityOutlined fontSize="small" aria-hidden />}
            onClick={() => onViewProduct?.(product)}
            aria-label={t('products.table.rowActions.view', { name: product.name })}
            sx={{ fontWeight: 800, borderRadius: 2, textTransform: 'none' }}
          >
            {t('products.table.columns.actions')}
          </Button>
          {product.secondaryAction ? (
            <Button
              type="button"
              variant="outlined"
              color={product.secondaryAction === 'approve' ? 'primary' : 'error'}
              onClick={() => onSecondaryActionClick?.(product)}
              aria-label={
                product.secondaryAction === 'approve'
                  ? t('products.table.rowActions.approveInCatalog', { name: product.name })
                  : t('products.table.rowActions.blockByAdmin', { name: product.name })
              }
              sx={{ fontWeight: 800, borderRadius: 2, minWidth: 0, px: 1.5 }}
            >
              {product.secondaryAction === 'approve' ? (
                <CheckCircleOutlineOutlined fontSize="small" />
              ) : (
                <BlockOutlined fontSize="small" />
              )}
            </Button>
          ) : null}
        </Stack>
      }
    />
  )
}
