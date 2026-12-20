'use client'

import Box from '@mui/material/Box'
import Pagination from '@mui/material/Pagination'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchShapeBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'

export type TablePaginationFooterProps = {
  /** Cantidad de elementos que se muestran actualmente (p. ej. filas en la página). */
  shownCount: number
  /** Total de elementos (filtrado o total server, según corresponda). */
  totalCount: number
  /** Texto del “sustantivo” (p. ej. 'usuarios', 'productos'). */
  itemLabel: string
  pageCount: number
  page: number
  onPageChange: (page: number) => void
  /** Deshabilita la paginación (p. ej. mientras el cuerpo de la tabla está cargando). */
  paginationDisabled?: boolean
}

export function TablePaginationFooter({
  shownCount,
  totalCount,
  itemLabel,
  pageCount,
  page,
  onPageChange,
  paginationDisabled = false,
}: TablePaginationFooterProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      alignItems="center"
      justifyContent="space-between"
      sx={{
        px: 2,
        py: 2,
        borderTop: `1px solid ${nc.outline_variant}`,
        bgcolor: alpha(nc.surface_container, 0.35),
      }}
    >
      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
        {t('common.pagination.showing')}{' '}
        <Box component="span" sx={{ color: 'text.primary', fontWeight: 800 }}>
          {shownCount}
        </Box>{' '}
        {t('common.pagination.of')}{' '}
        <Box component="span" sx={{ color: 'text.primary', fontWeight: 800 }}>
          {totalCount}
        </Box>{' '}
        {itemLabel}
      </Typography>
      {pageCount > 1 ? (
        <Pagination
          count={pageCount}
          page={page}
          onChange={(_, p) => onPageChange(p)}
          disabled={paginationDisabled}
          color="primary"
          shape="rounded"
          siblingCount={1}
          boundaryCount={1}
          sx={{
            '& .MuiPaginationItem-root': {
              fontWeight: 700,
              borderRadius: `${bazaarStitchShapeBorderRadiusPx}px`,
            },
            '& .Mui-selected': {
              bgcolor: 'primary.main',
              color: nc.on_primary,
              '&:hover': { bgcolor: 'primary.dark' },
            },
          }}
        />
      ) : null}
    </Stack>
  )
}

