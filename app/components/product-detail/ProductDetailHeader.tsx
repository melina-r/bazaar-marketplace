'use client'

import { useMemo } from 'react'

import ArrowBack from '@mui/icons-material/ArrowBack'
import EditOutlined from '@mui/icons-material/EditOutlined'
import EditOffOutlined from '@mui/icons-material/EditOffOutlined'

import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { ProductInlineDescription } from '@/app/components/product-detail/ProductInlineDescription'
import { productDetailEyebrowSx, productDetailSectionSx } from '@/app/components/product-detail/product-detail-section'
import { useTranslations } from '@/app/i18n/use-translations'
import { dateFromGatewayAdminIso } from '@/app/lib/gateway/date-from-gateway-admin-iso'
import type { ProductCategoryKey } from '@/app/lib/products/product-category'

export type ProductDetailHeaderProps = {
  productName: string
  description: string
  categoryKey?: ProductCategoryKey
  createdAt?: string
  updatedAt?: string
  editing: boolean
  onBack?: () => void
  onToggleEditing?: () => void
  onDescriptionChange?: (description: string) => void
}

function formatAdminTimestamp(iso: string | undefined, locale: string, timeZone?: string): string | null {
  const s = iso?.trim()
  if (!s) return null
  const d = dateFromGatewayAdminIso(s)
  if (Number.isNaN(d.getTime())) return s
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    ...(timeZone ? { timeZone } : {}),
  }).format(d)
}

export function ProductDetailHeader({
  productName,
  description,
  categoryKey,
  createdAt,
  updatedAt,
  editing,
  onBack,
  onToggleEditing,
  onDescriptionChange,
}: ProductDetailHeaderProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t, categoryLabel, intlLocale } = useTranslations()

  const clientFormattedDates = useMemo(() => {
    if (typeof window === 'undefined') return null
    let timeZone: string | undefined
    try {
      timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
    } catch {
      timeZone = undefined
    }
    return {
      created: formatAdminTimestamp(createdAt, intlLocale, timeZone),
      updated: formatAdminTimestamp(updatedAt, intlLocale, timeZone),
    }
  }, [createdAt, updatedAt, intlLocale])

  const createdFmt = clientFormattedDates?.created ?? null
  const updatedFmt = clientFormattedDates?.updated ?? null
  const categoryText = categoryKey ? categoryLabel(categoryKey) : null

  return (
    <Stack spacing={2}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" useFlexGap spacing={1.5}>
        <Button
          type="button"
          variant="text"
          startIcon={<ArrowBack aria-hidden />}
          onClick={onBack}
          sx={{ fontWeight: 800, textTransform: 'none', color: 'text.secondary', px: 0.5 }}
        >
          {t('products.detail.header.back')}
        </Button>
        <Typography component="span" sx={productDetailEyebrowSx(theme)}>
          {t('products.detail.header.eyebrow')}
        </Typography>
      </Stack>

      <Paper
        elevation={0}
        sx={{
          ...productDetailSectionSx(theme),
          background: `linear-gradient(135deg, ${alpha(nc.surface_container_lowest, 1)} 0%, ${alpha(nc.surface_container_low, 0.65)} 100%)`,
        }}
      >
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          alignItems={{ xs: 'flex-start', md: 'flex-end' }}
          justifyContent="space-between"
        >
          <Stack spacing={1.25} minWidth={0} sx={{ flex: 1 }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Typography
                component="h1"
                variant="h4"
                sx={{
                  fontWeight: 900,
                  letterSpacing: '-0.03em',
                  lineHeight: 1.1,
                }}
              >
                {productName}
              </Typography>
              {categoryText ? (
                <Chip
                  size="small"
                  label={categoryText}
                  sx={{ fontWeight: 800, borderRadius: 999, bgcolor: alpha(nc.primary_container, 0.35) }}
                />
              ) : null}
            </Stack>

            <ProductInlineDescription
              description={description}
              editing={editing}
              onChange={onDescriptionChange}
            />

            {createdFmt || updatedFmt ? (
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }} suppressHydrationWarning>
                {createdFmt ? t('products.detail.header.created', { date: createdFmt }) : null}
                {createdFmt && updatedFmt ? ' · ' : null}
                {updatedFmt ? t('products.detail.header.updated', { date: updatedFmt }) : null}
              </Typography>
            ) : null}
          </Stack>

          <Button
            type="button"
            variant={editing ? 'outlined' : 'contained'}
            color={editing ? 'inherit' : 'primary'}
            startIcon={editing ? <EditOffOutlined aria-hidden /> : <EditOutlined aria-hidden />}
            onClick={onToggleEditing}
            aria-pressed={editing}
            sx={{
              flexShrink: 0,
              fontWeight: 800,
              textTransform: 'none',
              borderRadius: 999,
              px: 2.5,
              py: 1,
              ...(editing
                ? {
                    borderColor: alpha(nc.outline_variant, 0.9),
                    color: 'text.primary',
                  }
                : {
                    boxShadow: `0 8px 20px -6px ${alpha(nc.primary, 0.35)}`,
                  }),
            }}
          >
            {editing ? t('products.detail.header.cancelEdit') : t('products.detail.header.edit')}
          </Button>
        </Stack>
      </Paper>
    </Stack>
  )
}
