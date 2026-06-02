'use client'

import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'

export type ProductShippingConfigCardProps = {
  freeShipping: boolean
  showroomPickup: boolean
  editable?: boolean
  onChange?: (next: { freeShipping: boolean; showroomPickup: boolean }) => void
}

export function ProductShippingConfigCard({ freeShipping, showroomPickup, editable = true, onChange }: ProductShippingConfigCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()

  const rowSx = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    px: 2,
    py: 1.5,
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    bgcolor: alpha(nc.surface_container, 0.25),
    border: `1px solid ${alpha(nc.outline_variant, 0.65)}`,
  }

  return (
    <Stack
      spacing={2}
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
        border: `1px solid ${alpha(nc.outline_variant, 0.75)}`,
        bgcolor: nc.surface_container_lowest,
        boxShadow: theme.stitch.editorialShadow,
        p: 2.5,
      }}
    >
      <Typography component="h2" variant="h6" sx={{ fontWeight: 900, color: 'text.primary' }}>
        {t('products.detail.shipping.title')}
      </Typography>

      <Stack spacing={1.25}>
        <Stack direction="row" sx={rowSx}>
          <Typography sx={{ fontWeight: 800, color: 'text.primary' }}>{t('products.detail.shipping.freeShipping')}</Typography>
          <Switch
            checked={freeShipping}
            disabled={!editable}
            onChange={(_, v) => onChange?.({ freeShipping: v, showroomPickup })}
            slotProps={{ input: { 'aria-label': t('products.detail.shipping.freeShipping') } }}
          />
        </Stack>

        <Stack direction="row" sx={rowSx}>
          <Typography sx={{ fontWeight: 800, color: 'text.primary' }}>{t('products.detail.shipping.showroomPickup')}</Typography>
          <Switch
            checked={showroomPickup}
            disabled={!editable}
            onChange={(_, v) => onChange?.({ freeShipping, showroomPickup: v })}
            slotProps={{ input: { 'aria-label': t('products.detail.shipping.showroomPickup') } }}
          />
        </Stack>
      </Stack>
    </Stack>
  )
}
