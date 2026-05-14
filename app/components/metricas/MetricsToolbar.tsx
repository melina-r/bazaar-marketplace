'use client'

import DownloadOutlined from '@mui/icons-material/DownloadOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonGroup from '@mui/material/ButtonGroup'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

export type MetricsPeriodId = '7d' | '30d' | '90d'

export type MetricsToolbarProps = {
  period: MetricsPeriodId
  onPeriodChange?: (period: MetricsPeriodId) => void
  onExportCsvClick?: () => void
}

export function MetricsToolbar({ period, onPeriodChange, onExportCsvClick }: MetricsToolbarProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <Stack
      direction={{ xs: 'column', md: 'row' }}
      spacing={{ xs: 2, md: 3 }}
      alignItems={{ xs: 'stretch', md: 'center' }}
      justifyContent="space-between"
      sx={{ pb: 1 }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={{ xs: 1.25, md: 2.5 }}
          alignItems={{ xs: 'stretch', md: 'center' }}
          justifyContent={{ md: 'flex-start' }}
        >
          <Typography
            variant="overline"
            sx={{
              letterSpacing: '0.14em',
              fontWeight: 900,
              color: nc.on_surface_variant,
              lineHeight: 1.1,
              pt: { md: 0.25 },
              whiteSpace: { md: 'nowrap' },
            }}
          >
            Período de Análisis
          </Typography>
          <ButtonGroup
            variant="outlined"
            sx={{
              bgcolor: nc.surface_container_lowest,
              borderRadius: 999,
              border: `1px solid ${alpha(nc.outline_variant, 0.7)}`,
              overflow: 'hidden',
              '& .MuiButton-root': { border: 0, px: 2.25, py: 1, fontWeight: 800 },
            }}
          >
            <Button
              aria-pressed={period === '7d'}
              onClick={() => onPeriodChange?.('7d')}
              sx={{
                bgcolor: period === '7d' ? alpha(nc.primary, theme.palette.mode === 'dark' ? 0.25 : 0.12) : 'transparent',
              }}
            >
              7 días
            </Button>
            <Button
              aria-pressed={period === '30d'}
              onClick={() => onPeriodChange?.('30d')}
              sx={{
                bgcolor: period === '30d' ? alpha(nc.primary, theme.palette.mode === 'dark' ? 0.25 : 0.12) : 'transparent',
              }}
            >
              30 días
            </Button>
            <Button
              aria-pressed={period === '90d'}
              onClick={() => onPeriodChange?.('90d')}
              sx={{
                bgcolor: period === '90d' ? alpha(nc.primary, theme.palette.mode === 'dark' ? 0.25 : 0.12) : 'transparent',
              }}
            >
              90 días
            </Button>
          </ButtonGroup>
        </Stack>
      </Box>

      {onExportCsvClick ? (
        <Button
          variant="contained"
          startIcon={<DownloadOutlined aria-hidden />}
          onClick={onExportCsvClick}
          sx={{
            alignSelf: { xs: 'stretch', md: 'center' },
            px: 2.5,
            py: 1.25,
            borderRadius: 999,
            backgroundImage: theme.stitch.mainCtaGradient,
            boxShadow: theme.stitch.editorialShadow,
            fontWeight: 900,
            '&:hover': { backgroundImage: theme.stitch.mainCtaGradient, opacity: 0.96 },
          }}
        >
          Exportar CSV
        </Button>
      ) : null}
    </Stack>
  )
}

