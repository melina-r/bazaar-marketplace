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
import { dateFromGatewayAdminIso } from '@/app/lib/gateway/date-from-gateway-admin-iso'

export type ProductDetailHeaderProps = {
  productName: string
  description: string
  categoryLabel?: string
  createdAt?: string
  updatedAt?: string
  editing: boolean
  onBack?: () => void
  onToggleEditing?: () => void
  onDescriptionChange?: (description: string) => void
}

function clientPreferredLocales(): Intl.LocalesArgument {
  if (typeof navigator === 'undefined') return undefined
  if (navigator.languages?.length) return [...navigator.languages]
  return navigator.language || undefined
}

function formatAdminTimestamp(iso: string | undefined, locales?: Intl.LocalesArgument, timeZone?: string): string | null {
  const s = iso?.trim()
  if (!s) return null
  const d = dateFromGatewayAdminIso(s)
  if (Number.isNaN(d.getTime())) return s
  return new Intl.DateTimeFormat(locales as string[], {
    dateStyle: 'medium',
    timeStyle: 'short',
    ...(timeZone ? { timeZone } : {}),
  }).format(d)
}

export function ProductDetailHeader({
  productName,
  description,
  categoryLabel,
  createdAt,
  updatedAt,
  editing,
  onBack,
  onToggleEditing,
  onDescriptionChange,
}: ProductDetailHeaderProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  const clientFormattedDates = useMemo(() => {
    if (typeof window === 'undefined') return null
    const locales = clientPreferredLocales()
    let timeZone: string | undefined
    try {
      timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
    } catch {
      timeZone = undefined
    }
    return {
      created: formatAdminTimestamp(createdAt, locales, timeZone),
      updated: formatAdminTimestamp(updatedAt, locales, timeZone),
    }
  }, [createdAt, updatedAt])

  const createdFmt = clientFormattedDates?.created ?? null
  const updatedFmt = clientFormattedDates?.updated ?? null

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
          Volver a productos
        </Button>
        <Typography component="span" sx={productDetailEyebrowSx(theme)}>
          Inventario · Detalle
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
              {categoryLabel ? (
                <Chip
                  size="small"
                  label={categoryLabel}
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
                {createdFmt ? <>Creado {createdFmt}</> : null}
                {createdFmt && updatedFmt ? ' · ' : null}
                {updatedFmt ? <>Actualizado {updatedFmt}</> : null}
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
            {editing ? 'Cancelar edición' : 'Editar producto'}
          </Button>
        </Stack>
      </Paper>
    </Stack>
  )
}
