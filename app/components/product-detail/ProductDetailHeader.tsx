'use client'

import { useMemo } from 'react'

import ArrowBack from '@mui/icons-material/ArrowBack'
import EditOutlined from '@mui/icons-material/EditOutlined'
import EditOffOutlined from '@mui/icons-material/EditOffOutlined'
import Star from '@mui/icons-material/Star'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import type { ProductDetailDraft } from '@/app/components/product-detail/types'
import { dateFromGatewayAdminIso } from '@/app/lib/gateway/date-from-gateway-admin-iso'

export type ProductDetailHeaderProps = {
  productName: string
  stock: number
  sellerPublicationStatus: ProductDetailDraft['sellerPublicationStatus']
  featured: boolean
  sellerId?: string
  categoryLabel?: string
  adminStatus?: ProductDetailDraft['adminStatus']
  createdAt?: string
  updatedAt?: string
  editing: boolean
  onBack?: () => void
  onToggleEditing?: () => void
}

/** Prioridad de idioma del navegador (`navigator.languages`); en SSR queda `undefined` (locale del entorno Node). */
function clientPreferredLocales(): Intl.LocalesArgument {
  if (typeof navigator === 'undefined') return undefined
  if (navigator.languages?.length) return [...navigator.languages]
  return navigator.language || undefined
}

type FormatAdminTimestampOpts = {
  locales?: Intl.LocalesArgument
  /** IANA, p. ej. `America/Argentina/Buenos_Aires`; en el navegador conviene fijarlo para no usar la TZ del servidor en SSR. */
  timeZone?: string
}

function formatAdminTimestamp(iso: string | undefined, opts?: FormatAdminTimestampOpts): string | null {
  const s = iso?.trim()
  if (!s) return null
  const d = dateFromGatewayAdminIso(s)
  if (Number.isNaN(d.getTime())) return s
  const { locales, timeZone } = opts ?? {}
  return new Intl.DateTimeFormat(locales as string[], {
    dateStyle: 'medium',
    timeStyle: 'short',
    ...(timeZone ? { timeZone } : {}),
  }).format(d)
}

function publicationLabel(status: ProductDetailDraft['sellerPublicationStatus']) {
  if (status === 'active') return 'Publicación: activa'
  return 'Publicación: pausada'
}

function adminCatalogLabel(admin: ProductDetailDraft['adminStatus']) {
  if (admin === 'blocked') return 'Admin: bloqueado'
  return 'Admin: permitido'
}

export function ProductDetailHeader({
  productName,
  stock,
  sellerPublicationStatus,
  featured,
  sellerId,
  categoryLabel,
  adminStatus,
  createdAt,
  updatedAt,
  editing,
  onBack,
  onToggleEditing,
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
      created: formatAdminTimestamp(createdAt, { locales, timeZone }),
      updated: formatAdminTimestamp(updatedAt, { locales, timeZone }),
    }
  }, [createdAt, updatedAt])

  const statusChipSx = {
    fontWeight: 900,
    letterSpacing: '0.16em',
    textTransform: 'uppercase' as const,
    height: 30,
    borderRadius: 999,
    border: `1px solid ${nc.outline_variant}`,
    bgcolor: alpha(nc.surface_container, 0.75),
  }

  const stockLabel = stock <= 0 ? 'Sin stock' : `Stock: ${stock}`
  const admin = adminStatus ?? 'allowed'
  const createdFmt = clientFormattedDates?.created ?? null
  const updatedFmt = clientFormattedDates?.updated ?? null

  return (
    <Stack spacing={2.25}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2} flexWrap="wrap" useFlexGap>
        <Button
          type="button"
          variant="text"
          startIcon={<ArrowBack aria-hidden />}
          onClick={onBack}
          sx={{ fontWeight: 800, textTransform: 'none', color: 'text.secondary', px: 0.5 }}
        >
          Volver a productos
        </Button>

        <IconButton
          type="button"
          aria-label={editing ? 'Salir de edición' : 'Editar campos'}
          aria-pressed={editing}
          onClick={onToggleEditing}
          sx={{
            width: 44,
            height: 44,
            borderRadius: 999,
            border: `1px solid ${alpha(nc.outline_variant, 0.75)}`,
            bgcolor: alpha(nc.surface_container, 0.5),
            '&:hover': { bgcolor: alpha(nc.surface_container_high, 0.7) },
          }}
        >
          {editing ? <EditOffOutlined aria-hidden /> : <EditOutlined aria-hidden />}
        </IconButton>
      </Stack>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ xs: 'flex-start', md: 'center' }}>
        <Typography
          component="h1"
          variant="h3"
          sx={{ fontWeight: 900, letterSpacing: '-0.03em', textDecoration: 'underline', textDecorationThickness: '3px' }}
        >
          {productName}
        </Typography>

        <Box sx={{ flex: 1 }} />

        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <Chip label={stockLabel} sx={statusChipSx} />
          <Chip label={publicationLabel(sellerPublicationStatus)} sx={statusChipSx} />
          <Chip
            label={adminCatalogLabel(admin)}
            sx={{
              ...statusChipSx,
              ...(admin === 'blocked'
                ? {
                    bgcolor: alpha(theme.palette.error.main, 0.12),
                    borderColor: alpha(theme.palette.error.main, 0.35),
                    color: theme.palette.error.main,
                  }
                : {
                    bgcolor: alpha(theme.palette.success.main, 0.08),
                    borderColor: alpha(theme.palette.success.main, 0.28),
                    color: theme.palette.success.dark,
                  }),
            }}
          />
          {featured ? (
            <Chip
              icon={<Star fontSize="small" aria-hidden />}
              label="Destacado"
              sx={{
                ...statusChipSx,
                bgcolor: alpha(nc.tertiary_container, 0.45),
                borderColor: alpha(nc.tertiary, 0.35),
              }}
            />
          ) : null}
        </Stack>
      </Stack>

      {categoryLabel || sellerId ? (
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
          {categoryLabel ? (
            <Chip size="small" label={categoryLabel} sx={{ fontWeight: 800, borderRadius: 999 }} variant="outlined" />
          ) : null}
          {sellerId ? (
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 700 }}>
              Vendedor: <Box component="span" sx={{ color: 'text.primary', fontWeight: 800 }}>{sellerId}</Box>
            </Typography>
          ) : null}
        </Stack>
      ) : null}

      {createdFmt || updatedFmt ? (
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }} suppressHydrationWarning>
          {createdFmt ? (
            <>
              Creado: <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>{createdFmt}</Box>
            </>
          ) : null}
          {createdFmt && updatedFmt ? ' · ' : null}
          {updatedFmt ? (
            <>
              Actualizado: <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>{updatedFmt}</Box>
            </>
          ) : null}
        </Typography>
      ) : null}

      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 720 }}>
        Editá los detalles de tu pieza artesanal. Recordá que las descripciones precisas ayudan a la conversión.
      </Typography>
    </Stack>
  )
}
