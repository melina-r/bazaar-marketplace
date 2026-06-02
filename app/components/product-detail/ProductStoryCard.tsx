'use client'

import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

import { ProductInlineDescription } from '@/app/components/product-detail/ProductInlineDescription'
import { productDetailSectionSx, productDetailSectionTitleSx } from '@/app/components/product-detail/product-detail-section'
import { useTranslations } from '@/app/i18n/use-translations'

export type ProductStoryCardProps = {
  curatedDescription: string
  editable?: boolean
  onChange?: (next: { curatedDescription: string }) => void
}

/** Bloque de descripción en tarjeta (Storybook); en la app va inline en el header. */
export function ProductStoryCard({ curatedDescription, editable = true, onChange }: ProductStoryCardProps) {
  const theme = useTheme()
  const { t } = useTranslations()

  return (
    <Stack spacing={1.5} sx={productDetailSectionSx(theme)}>
      <Typography component="h2" variant="subtitle1" sx={productDetailSectionTitleSx(theme)}>
        {t('products.detail.description.title')}
      </Typography>
      <ProductInlineDescription
        description={curatedDescription}
        editing={editable}
        onChange={(description) => onChange?.({ curatedDescription: description })}
      />
    </Stack>
  )
}
