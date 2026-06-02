'use client'

import Star from '@mui/icons-material/Star'

import Chip from '@mui/material/Chip'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import type { ProductAdminStateChange } from '@/app/components/product-detail/product-admin-state'
import {
  productDetailSectionSx,
  productDetailSectionTitleSx,
  productDetailSubsectionLabelSx,
} from '@/app/components/product-detail/product-detail-section'
import type { ProductDetailDraft } from '@/app/components/product-detail/types'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

export type ProductCatalogStatusCardProps = {
  stock: number
  sellerPublicationStatus: ProductDetailDraft['sellerPublicationStatus']
  adminStatus?: ProductDetailDraft['adminStatus']
  featured?: boolean
  editing: boolean
  onAdminStateChange?: (next: ProductAdminStateChange) => void
  /** Sin tarjeta propia (panel lateral unificado). */
  embedded?: boolean
}

type StatusRowProps = {
  label: string
  value: string
  tone?: 'default' | 'success' | 'warning' | 'error' | 'neutral'
}

function StatusRow({ label, value, tone = 'default' }: StatusRowProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  const chipSx = {
    fontWeight: 800,
    fontSize: 12,
    letterSpacing: '0.02em',
    height: 28,
    borderRadius: 999,
    textTransform: 'none' as const,
  }

  let chipColors = {
    bgcolor: alpha(nc.surface_container, 0.85),
    color: nc.on_surface,
    border: `1px solid ${alpha(nc.outline_variant, 0.8)}`,
  }

  if (tone === 'success') {
    chipColors = {
      bgcolor: alpha(theme.palette.success.main, 0.1),
      color: theme.palette.success.dark,
      border: `1px solid ${alpha(theme.palette.success.main, 0.28)}`,
    }
  } else if (tone === 'warning') {
    chipColors = {
      bgcolor: alpha(nc.secondary_container, 0.55),
      color: nc.on_secondary_container,
      border: `1px solid ${alpha(nc.secondary, 0.22)}`,
    }
  } else if (tone === 'error') {
    chipColors = {
      bgcolor: alpha(theme.palette.error.main, 0.1),
      color: theme.palette.error.main,
      border: `1px solid ${alpha(theme.palette.error.main, 0.3)}`,
    }
  } else if (tone === 'neutral') {
    chipColors = {
      bgcolor: alpha(nc.outline_variant, 0.35),
      color: nc.on_surface_variant,
      border: `1px solid ${alpha(nc.outline, 0.2)}`,
    }
  }

  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 700 }}>
        {label}
      </Typography>
      <Chip size="small" label={value} sx={{ ...chipSx, ...chipColors }} />
    </Stack>
  )
}

export function ProductCatalogStatusCard({
  stock,
  sellerPublicationStatus,
  adminStatus,
  featured = false,
  editing,
  onAdminStateChange,
  embedded = false,
}: ProductCatalogStatusCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const admin = adminStatus ?? 'allowed'

  const fieldSx = {
    '& .MuiOutlinedInput-root': {
      borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
      bgcolor: alpha(nc.surface_container, 0.35),
    },
    '& .MuiInputLabel-root': { fontWeight: 700 },
  }

  const stockTone: StatusRowProps['tone'] = stock <= 0 ? 'neutral' : 'default'
  const publicationTone: StatusRowProps['tone'] = sellerPublicationStatus === 'active' ? 'success' : 'warning'
  const adminTone: StatusRowProps['tone'] = admin === 'blocked' ? 'error' : 'success'

  const body = (
    <>
      {editing ? (
        <Stack spacing={2}>
          <TextField
            type="number"
            label="Unidades en stock"
            size="small"
            fullWidth
            value={stock}
            inputProps={{ min: 0, step: 1, 'aria-label': 'Stock en unidades' }}
            onChange={(e) => {
              const raw = e.target.value
              const parsed = raw === '' ? 0 : Number.parseInt(raw, 10)
              const nextStock = Number.isFinite(parsed) ? Math.max(0, parsed) : 0
              onAdminStateChange?.({ stock: nextStock })
            }}
            sx={fieldSx}
          />
          <FormControl size="small" fullWidth sx={fieldSx}>
            <InputLabel id="product-detail-publication-label">Publicación del vendedor</InputLabel>
            <Select
              labelId="product-detail-publication-label"
              label="Publicación del vendedor"
              value={sellerPublicationStatus}
              onChange={(e) =>
                onAdminStateChange?.({
                  sellerPublicationStatus: e.target.value as ProductDetailDraft['sellerPublicationStatus'],
                })
              }
            >
              <MenuItem value="active">Activa en catálogo</MenuItem>
              <MenuItem value="paused">Pausada por el vendedor</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth sx={fieldSx}>
            <InputLabel id="product-detail-admin-label">Moderación admin</InputLabel>
            <Select
              labelId="product-detail-admin-label"
              label="Moderación admin"
              value={admin}
              onChange={(e) =>
                onAdminStateChange?.({ adminStatus: e.target.value as ProductDetailDraft['adminStatus'] })
              }
            >
              <MenuItem value="allowed">Visible (permitido)</MenuItem>
              <MenuItem value="blocked">Bloqueado por admin</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      ) : (
        <Stack
          spacing={0}
          sx={{
            '& > *': {
              py: 1.25,
              borderBottom: `1px solid ${alpha(nc.outline_variant, 0.5)}`,
            },
            '& > *:last-child': { borderBottom: 0, pb: 0 },
            '& > *:first-of-type': { pt: 0 },
          }}
        >
          <StatusRow
            label="Inventario"
            value={stock <= 0 ? 'Sin stock' : `${stock} unidades`}
            tone={stockTone}
          />
          <StatusRow
            label="Publicación"
            value={sellerPublicationStatus === 'active' ? 'Activa' : 'Pausada'}
            tone={publicationTone}
          />
          <StatusRow
            label="Moderación admin"
            value={admin === 'blocked' ? 'Bloqueado' : 'Permitido'}
            tone={adminTone}
          />
          {featured ? (
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 700 }}>
                Destacado
              </Typography>
              <Chip
                size="small"
                icon={<Star fontSize="small" aria-hidden />}
                label="Sí"
                sx={{
                  fontWeight: 800,
                  bgcolor: alpha(nc.tertiary_container, 0.45),
                  border: `1px solid ${alpha(nc.tertiary, 0.3)}`,
                }}
              />
            </Stack>
          ) : null}
        </Stack>
      )}
    </>
  )

  if (embedded) {
    return (
      <Stack spacing={1.5}>
        <Typography component="span" sx={productDetailSubsectionLabelSx(theme)}>
          Estado
        </Typography>
        {body}
      </Stack>
    )
  }

  return (
    <Stack spacing={2} sx={productDetailSectionSx(theme)}>
      <Typography component="h2" variant="subtitle1" sx={productDetailSectionTitleSx(theme)}>
        Estado en catálogo
      </Typography>
      {body}
    </Stack>
  )
}
