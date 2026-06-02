'use client'

import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'

import { useTranslations } from '@/app/i18n/use-translations'

/** Placeholder mientras baja el chunk de una sección del backoffice (sidebar). */
export function BackofficeRouteLoading() {
  const { t } = useTranslations()

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }} role="status" aria-label={t('common.loadingSection')}>
      <CircularProgress />
    </Box>
  )
}
