'use client'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import {
  productDetailSectionSx,
  productDetailSectionTitleSx,
  productDetailSubsectionLabelSx,
} from '@/app/components/product-detail/product-detail-section'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { formatMarketplaceAmount } from '@/app/lib/marketplace-currency'
import { useTranslations } from '@/app/i18n/use-translations'

export type ProductPricingCardProps = {
  priceArs: number
  editable?: boolean
  onChange?: (next: { priceArs: number }) => void
  embedded?: boolean
}

export function ProductPricingCard({ priceArs, editable = true, onChange, embedded = false }: ProductPricingCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t, intlLocale } = useTranslations()

  const formatPrice = (n: number) => formatMarketplaceAmount(n, intlLocale)

  const field = (
    <TextField
      fullWidth
      size="small"
      value={formatPrice(priceArs)}
      inputMode="numeric"
      disabled={!editable}
      onChange={(e) => {
        const raw = e.target.value.replace(/[^\d]/g, '')
        const nextPrice = raw === '' ? 0 : Number(raw)
        onChange?.({ priceArs: nextPrice })
      }}
      inputProps={{ 'aria-label': t('products.detail.pricing.salePriceAria') }}
      sx={{
        '& .MuiOutlinedInput-root': {
          borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
          bgcolor: alpha(nc.surface_container, 0.35),
          fontWeight: 900,
          fontSize: 18,
        },
      }}
    />
  )

  if (embedded) {
    return (
      <Stack spacing={1}>
        <Typography component="span" sx={productDetailSubsectionLabelSx(theme)}>
          {t('products.detail.pricing.salePriceLabel')}
        </Typography>
        {field}
      </Stack>
    )
  }

  return (
    <Stack spacing={2} sx={productDetailSectionSx(theme)}>
      <Typography component="h2" variant="subtitle1" sx={productDetailSectionTitleSx(theme)}>
        {t('products.detail.pricing.title')}
      </Typography>
      <Box>
        <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>
          {t('products.detail.pricing.salePriceLabel')}
        </Typography>
        <Box sx={{ mt: 0.75 }}>{field}</Box>
      </Box>
    </Stack>
  )
}
