'use client'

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

export type ProductDetailHeaderProps = {
  productName: string
  status: ProductDetailDraft['status']
  featured: boolean
  editing: boolean
  onBack?: () => void
  onToggleEditing?: () => void
}

function statusLabel(status: ProductDetailDraft['status']) {
  if (status === 'in_stock') return 'En stock'
  return 'Sin stock'
}

export function ProductDetailHeader({ productName, status, featured, editing, onBack, onToggleEditing }: ProductDetailHeaderProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  const statusChipSx = {
    fontWeight: 900,
    letterSpacing: '0.16em',
    textTransform: 'uppercase' as const,
    height: 30,
    borderRadius: 999,
    border: `1px solid ${nc.outline_variant}`,
    bgcolor: alpha(nc.surface_container, 0.75),
  }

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

        <Stack direction="row" spacing={1} alignItems="center">
          <Chip label={statusLabel(status)} sx={statusChipSx} />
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

      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 720 }}>
        Editá los detalles de tu pieza artesanal. Recordá que las descripciones precisas ayudan a la conversión.
      </Typography>
    </Stack>
  )
}

