'use client'

import Typography from '@mui/material/Typography'

import { useTranslations } from '@/app/i18n/use-translations'

export function OrdenesPageClient() {
  const { t } = useTranslations()

  return (
    <Typography variant="body1" color="text.secondary" sx={{ pt: 1 }}>
      {t('orders.underConstruction')}
    </Typography>
  )
}
