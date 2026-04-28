'use client'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

function ars(n: number) {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n)
}

export type ProductPricingCardProps = {
  priceArs: number
  unitCostArs?: number
  editable?: boolean
  onChange?: (next: { priceArs: number; unitCostArs?: number }) => void
}

export function ProductPricingCard({ priceArs, unitCostArs, editable = true, onChange }: ProductPricingCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  const marginPct =
    unitCostArs && unitCostArs > 0 && priceArs > 0 ? Math.max(0, Math.min(100, ((priceArs - unitCostArs) / priceArs) * 100)) : null

  const cardSx = {
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    border: `1px solid ${alpha(nc.outline_variant, 0.75)}`,
    bgcolor: nc.surface_container_lowest,
    boxShadow: theme.stitch.editorialShadow,
    p: 2.5,
  }

  return (
    <Stack spacing={2} sx={cardSx}>
      <Typography component="h2" variant="h6" sx={{ fontWeight: 900, color: 'text.primary' }}>
        Precio general
      </Typography>

      <Stack spacing={2}>
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>
            Precio de venta
          </Typography>
          <TextField
            fullWidth
            value={ars(priceArs)}
            inputMode="numeric"
            disabled={!editable}
            onChange={(e) => {
              const raw = e.target.value.replace(/[^\d]/g, '')
              const nextPrice = raw === '' ? 0 : Number(raw)
              onChange?.({ priceArs: nextPrice, unitCostArs })
            }}
            inputProps={{ 'aria-label': 'Precio de venta' }}
            sx={{
              mt: 0.75,
              '& .MuiOutlinedInput-root': {
                borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
                bgcolor: alpha(nc.surface_container, 0.35),
                fontWeight: 900,
                fontSize: 20,
              },
            }}
          />
        </Box>

        <Box>
          <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>
            Costo por unidad (opcional)
          </Typography>
          <TextField
            fullWidth
            value={unitCostArs === undefined ? '' : ars(unitCostArs)}
            placeholder="—"
            inputMode="numeric"
            disabled={!editable}
            onChange={(e) => {
              const raw = e.target.value.replace(/[^\d]/g, '')
              const nextCost = raw === '' ? undefined : Number(raw)
              onChange?.({ priceArs, unitCostArs: nextCost })
            }}
            inputProps={{ 'aria-label': 'Costo por unidad' }}
            sx={{
              mt: 0.75,
              '& .MuiOutlinedInput-root': {
                borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
                bgcolor: alpha(nc.surface_container, 0.25),
              },
            }}
          />
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
            Margen de ganancia:{' '}
            <Box component="span" sx={{ fontWeight: 900, color: 'text.primary' }}>
              {marginPct === null ? '—' : `${marginPct.toFixed(1)}%`}
            </Box>
          </Typography>
        </Box>
      </Stack>
    </Stack>
  )
}

