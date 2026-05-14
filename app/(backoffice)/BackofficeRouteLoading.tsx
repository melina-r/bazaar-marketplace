'use client'

import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'

/** Placeholder mientras baja el chunk de una sección del backoffice (sidebar). */
export function BackofficeRouteLoading() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }} role="status" aria-label="Cargando sección">
      <CircularProgress />
    </Box>
  )
}
