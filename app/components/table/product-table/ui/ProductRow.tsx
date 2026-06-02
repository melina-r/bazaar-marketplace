'use client'

import BlockOutlined from '@mui/icons-material/BlockOutlined'
import CheckCircleOutlineOutlined from '@mui/icons-material/CheckCircleOutlineOutlined'
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined'
import Avatar from '@mui/material/Avatar'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import TableCell from '@mui/material/TableCell'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import type { Theme } from '@mui/material/styles'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchShapeBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

export type ProductRowStatus = 'active' | 'disabled_by_admin' | 'paused_by_seller' | 'out_of_stock'

export type ProductRowSecondaryAction = 'approve' | 'disable'

export type AdminProductRow = {
  id: string
  name: string
  imageUrl?: string
  category?: string
  sellerId?: string
  sellerName?: string
  sellerAvatarUrl?: string
  priceCents?: number
  currency?: string
  status: ProductRowStatus
  secondaryAction?: ProductRowSecondaryAction
}

export type ProductRowProps = {
  product: AdminProductRow
  onViewProduct?: (product: AdminProductRow) => void
  onSecondaryActionClick?: (product: AdminProductRow) => void
}

function formatMoney(cents?: number, currency = 'ARS', locale = 'es-AR'): string {
  if (cents === undefined || cents === null) return '—'
  const n = Number(cents)
  if (!Number.isFinite(n)) return '—'
  // En el mock: "$12.500" (sin decimales).
  return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(n / 100)
}

function productStatusChip(theme: Theme, status: ProductRowStatus) {
  const nc = theme.stitch.namedColors
  const r = `${bazaarStitchShapeBorderRadiusPx}px`
  const base = {
    height: 30,
    fontWeight: 700,
    fontSize: 11,
    letterSpacing: '0.06em',
    textTransform: 'uppercase' as const,
    borderRadius: r,
    '& .MuiChip-label': { px: 1.25, py: 0.25, whiteSpace: 'normal' as const, lineHeight: 1.1 },
  }

  if (status === 'active') {
    return {
      label: 'Activo',
      sx: {
        ...base,
        bgcolor: alpha(nc.tertiary_fixed, 0.55),
        color: nc.on_tertiary_container,
        border: `1px solid ${alpha(nc.tertiary, 0.25)}`,
      },
    }
  }
  if (status === 'disabled_by_admin') {
    return {
      label: 'Deshabilitado\npor admin',
      sx: {
        ...base,
        bgcolor: nc.error_container,
        color: nc.on_error_container,
        border: 'none',
      },
    }
  }
  if (status === 'paused_by_seller') {
    return {
      label: 'Pausado',
      sx: {
        ...base,
        bgcolor: alpha(nc.secondary_container, 0.65),
        color: nc.on_secondary_container,
        border: `1px solid ${alpha(nc.secondary, 0.25)}`,
      },
    }
  }
  return {
    label: 'Sin stock',
    sx: {
      ...base,
      bgcolor: alpha(nc.outline_variant, 0.45),
      color: nc.on_surface_variant,
      border: `1px solid ${alpha(nc.outline, 0.2)}`,
    },
  }
}

function initials(name?: string) {
  const n = (name ?? '').trim()
  if (!n) return '?'
  const parts = n.split(/\s+/).filter(Boolean)
  if (parts.length === 1) return (parts[0][0] ?? '?').toUpperCase()
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase()
}

export function ProductRow({ product, onViewProduct, onSecondaryActionClick }: ProductRowProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const status = productStatusChip(theme, product.status)

  return (
    <TableRow
      hover
      sx={{
        // En el diseño, cada fila se percibe como "card" sobre el fondo.
        filter: `drop-shadow(0 10px 20px ${alpha(nc.inverse_surface, 0.08)})`,
        '& td': {
          py: 2.25,
          bgcolor: nc.surface_container_lowest,
          borderTop: `1px solid ${alpha(nc.outline_variant, 0.75)}`,
          borderBottom: `1px solid ${alpha(nc.outline_variant, 0.75)}`,
        },
        '& td:first-of-type': {
          borderTopLeftRadius: 18,
          borderBottomLeftRadius: 18,
          pl: 2.25,
          borderLeft: `1px solid ${alpha(nc.outline_variant, 0.75)}`,
        },
        '& td:last-of-type': {
          borderTopRightRadius: 18,
          borderBottomRightRadius: 18,
          pr: 2.25,
          borderRight: `1px solid ${alpha(nc.outline_variant, 0.75)}`,
        },
      }}
    >
      <TableCell>
        <Stack direction="row" spacing={1.75} alignItems="center" minWidth={0}>
          <Avatar
            src={product.imageUrl}
            alt=""
            sx={{
              width: 56,
              height: 56,
              borderRadius: 3,
              bgcolor: alpha(nc.primary, 0.12),
              color: 'primary.main',
              fontWeight: 800,
            }}
          >
            {(product.name.trim()[0] ?? '?').toUpperCase()}
          </Avatar>
          <Stack spacing={0.25} minWidth={0}>
            <Typography
              sx={{
                fontFamily: theme.typography.subtitle1.fontFamily,
                fontWeight: 800,
                letterSpacing: '-0.02em',
              }}
            >
              {product.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
              {product.category ? `Categoría: ${product.category}` : '—'}
            </Typography>
          </Stack>
        </Stack>
      </TableCell>

      <TableCell>
        <Stack direction="row" spacing={1.25} alignItems="center" minWidth={0}>
          <Avatar
            src={product.sellerAvatarUrl}
            alt=""
            sx={{
              width: 28,
              height: 28,
              fontSize: 12,
              fontWeight: 800,
              bgcolor: alpha(nc.secondary_container, 0.95),
              color: nc.on_secondary_fixed_variant,
            }}
          >
            {initials(product.sellerName ?? product.sellerId)}
          </Avatar>
          <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
            {product.sellerName ?? product.sellerId ?? '—'}
          </Typography>
        </Stack>
      </TableCell>

      <TableCell>
        <Typography variant="body2" sx={{ fontWeight: 900, letterSpacing: '-0.02em' }}>
          {formatMoney(product.priceCents, product.currency)}
        </Typography>
      </TableCell>

      <TableCell>
        <Chip size="small" label={status.label} sx={status.sx} />
      </TableCell>

      <TableCell align="right">
        <Stack direction="row" spacing={1} alignItems="center" justifyContent="flex-end">
          <IconButton
            size="small"
            aria-label={`Ver ${product.name}`}
            onClick={() => onViewProduct?.(product)}
            sx={{
              color: alpha(nc.on_surface_variant, 0.7),
              bgcolor: alpha(nc.surface_container, 0.6),
              '&:hover': { bgcolor: alpha(nc.surface_container, 0.9) },
            }}
          >
            <VisibilityOutlined fontSize="small" />
          </IconButton>
          {product.secondaryAction ? (
            <IconButton
              size="small"
              aria-label={
                product.secondaryAction === 'approve'
                  ? `Habilitar ${product.name} en el catálogo (admin)`
                  : `Bloquear ${product.name} por administración`
              }
              onClick={() => onSecondaryActionClick?.(product)}
              sx={{
                color: alpha(nc.on_surface_variant, 0.7),
                bgcolor: alpha(nc.surface_container, 0.6),
                '&:hover': { bgcolor: alpha(nc.surface_container, 0.9) },
              }}
            >
              {product.secondaryAction === 'approve' ? (
                <CheckCircleOutlineOutlined fontSize="small" />
              ) : (
                <BlockOutlined fontSize="small" />
              )}
            </IconButton>
          ) : null}
        </Stack>
      </TableCell>
    </TableRow>
  )
}

