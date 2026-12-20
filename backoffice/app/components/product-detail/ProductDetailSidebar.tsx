'use client'

import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { ProductCatalogStatusCard, type ProductCatalogStatusCardProps } from '@/app/components/product-detail/ProductCatalogStatusCard'
import { ProductPricingCard, type ProductPricingCardProps } from '@/app/components/product-detail/ProductPricingCard'
import { ProductSellerInfo, type ProductSellerInfoProps } from '@/app/components/product-detail/ProductSellerInfo'
import { productDetailSectionSx, productDetailSectionTitleSx } from '@/app/components/product-detail/product-detail-section'
import { useTranslations } from '@/app/i18n/use-translations'

export type ProductDetailSidebarProps = {
  status: ProductCatalogStatusCardProps
  seller: ProductSellerInfoProps
  pricing: ProductPricingCardProps
}

export function ProductDetailSidebar({ status, seller, pricing }: ProductDetailSidebarProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()

  return (
    <Stack spacing={2.5} sx={{ ...productDetailSectionSx(theme), height: '100%', flex: 1, minHeight: 0, boxSizing: 'border-box' }}>
      <Typography component="h2" variant="subtitle1" sx={productDetailSectionTitleSx(theme)}>
        {t('products.detail.sidebar.title')}
      </Typography>

      <ProductCatalogStatusCard {...status} embedded />
      <Divider sx={{ borderColor: alpha(nc.outline_variant, 0.55) }} />
      <ProductPricingCard {...pricing} embedded />
      <Divider sx={{ borderColor: alpha(nc.outline_variant, 0.55) }} />
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', minHeight: 0 }}>
        <ProductSellerInfo {...seller} embedded />
      </Box>
    </Stack>
  )
}
