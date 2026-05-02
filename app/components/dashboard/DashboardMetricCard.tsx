'use client'

import TrendingDown from '@mui/icons-material/TrendingDown'
import TrendingUp from '@mui/icons-material/TrendingUp'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

export type DashboardMetricCardProps = {
  title: string
  value: string
  supportingText?: string
  delta?: {
    value: string
    direction: 'up' | 'down'
    label?: string
  }
  tone?: 'default' | 'attention'
}

export function DashboardMetricCard({
  title,
  value,
  supportingText,
  delta,
  tone = 'default',
}: DashboardMetricCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const showAttention = tone === 'attention'
  const DeltaIcon = delta?.direction === 'down' ? TrendingDown : TrendingUp
  const deltaColor =
    delta?.direction === 'down'
      ? theme.palette.error.main
      : alpha(nc.primary, theme.palette.mode === 'dark' ? 0.85 : 0.9)

  return (
    <Card
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
        border: `1px solid ${alpha(nc.outline_variant, showAttention ? 0.75 : 0.55)}`,
        position: 'relative',
        overflow: 'hidden',
        bgcolor: showAttention ? alpha(nc.error_container, 0.9) : nc.surface_container_lowest,
        backgroundImage: showAttention
          ? `linear-gradient(180deg, ${alpha(nc.surface_container_lowest, 0.98)}, ${alpha(nc.error_container, 0.55)})`
          : `linear-gradient(180deg, ${alpha(nc.surface_container_lowest, 0.98)}, ${alpha(nc.surface_container_low, 0.55)})`,
        boxShadow: theme.stitch.editorialShadow,
        height: '100%',
        transform: 'translateY(0)',
        transition: 'transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow:
            theme.palette.mode === 'dark'
              ? `0px 18px 44px ${alpha(nc.inverse_surface, 0.22)}`
              : `0px 18px 44px ${alpha(nc.primary, 0.12)}`,
          borderColor: alpha(nc.outline_variant, showAttention ? 0.85 : 0.7),
        },
        '&:active': { transform: 'translateY(-1px)' },
      }}
    >
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: -40,
          background: `radial-gradient(520px 220px at 110% -10%, ${alpha(nc.primary, theme.palette.mode === 'dark' ? 0.18 : 0.12)}, transparent 60%)`,
          pointerEvents: 'none',
        }}
      />
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 }, position: 'relative' }}>
        <Stack spacing={1.25}>
          <Typography
            variant="overline"
            sx={{
              letterSpacing: '0.14em',
              fontWeight: 900,
              color: showAttention ? nc.on_error_container : nc.on_surface_variant,
            }}
          >
            {title}
          </Typography>

          <Stack direction="row" alignItems="baseline" justifyContent="space-between" spacing={2}>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 900,
                letterSpacing: '-0.03em',
                color: showAttention ? nc.on_error_container : nc.on_surface,
              }}
            >
              {value}
            </Typography>

            {delta ? (
              <Chip
                size="small"
                icon={<DeltaIcon fontSize="small" aria-hidden />}
                label={delta.value}
                sx={{
                  height: 28,
                  fontWeight: 900,
                  borderRadius: 999,
                  bgcolor: alpha(deltaColor, theme.palette.mode === 'dark' ? 0.16 : 0.12),
                  color: deltaColor,
                  border: `1px solid ${alpha(deltaColor, theme.palette.mode === 'dark' ? 0.35 : 0.22)}`,
                  '& .MuiChip-icon': { color: deltaColor },
                }}
              />
            ) : null}
          </Stack>

          {supportingText || delta?.label ? (
            <Stack direction="row" spacing={1} alignItems="center" sx={{ minHeight: 20 }}>
              {supportingText ? (
                <Typography
                  variant="caption"
                  sx={{
                    color: showAttention ? alpha(nc.on_error_container, 0.85) : nc.on_surface_variant,
                    fontWeight: 700,
                  }}
                >
                  {supportingText}
                </Typography>
              ) : null}
              {delta?.label ? (
                <Box
                  component="span"
                  sx={{
                    color: showAttention ? alpha(nc.on_error_container, 0.8) : alpha(nc.on_surface_variant, 0.9),
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {delta.label}
                </Box>
              ) : null}
            </Stack>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  )
}

