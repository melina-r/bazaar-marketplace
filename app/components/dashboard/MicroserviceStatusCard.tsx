'use client'

import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded'
import HubRounded from '@mui/icons-material/HubRounded'
import Inventory2Rounded from '@mui/icons-material/Inventory2Rounded'
import LanguageRounded from '@mui/icons-material/LanguageRounded'
import PaymentsRounded from '@mui/icons-material/PaymentsRounded'
import ScheduleRounded from '@mui/icons-material/ScheduleRounded'
import VpnKeyRounded from '@mui/icons-material/VpnKeyRounded'
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { TrendPulse } from '@/app/components/dashboard/TrendPulse'

export type MicroserviceHealth = 'ok' | 'degraded'

export type MicroserviceKind = 'gateway' | 'auth' | 'catalog' | 'payments'

export type MicroserviceStatusCardProps = {
  kind: MicroserviceKind
  name: string
  region: string
  uptimeLabel: string
  latencyMs: number
  health: MicroserviceHealth
  /** Valores 0..1 para un mini “sparkline” (mock). */
  spark?: number[]
}

function IconForKind({ kind }: { kind: MicroserviceKind }) {
  const sx = { fontSize: 22 }
  switch (kind) {
    case 'gateway':
      return <HubRounded sx={sx} aria-hidden />
    case 'auth':
      return <VpnKeyRounded sx={sx} aria-hidden />
    case 'catalog':
      return <Inventory2Rounded sx={sx} aria-hidden />
    case 'payments':
      return <PaymentsRounded sx={sx} aria-hidden />
    default:
      return <HubRounded sx={sx} aria-hidden />
  }
}

export function MicroserviceStatusCard({
  kind,
  name,
  region,
  uptimeLabel,
  latencyMs,
  health,
  spark,
}: MicroserviceStatusCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  const isDegraded = health === 'degraded'
  const accent = isDegraded ? theme.palette.error.main : nc.primary

  return (
    <Card
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx * 1.25}px`,
        border: `1px solid ${alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.18 : 0.55)}`,
        position: 'relative',
        overflow: 'hidden',
        bgcolor: nc.surface_container_lowest,
        backgroundImage: `linear-gradient(180deg, ${alpha(nc.surface_container_lowest, 0.98)}, ${alpha(nc.surface_container_low, 0.55)})`,
        boxShadow: theme.stitch.editorialShadow,
        transform: 'translateY(0)',
        transition: 'transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow:
            theme.palette.mode === 'dark'
              ? `0px 18px 44px ${alpha(nc.inverse_surface, 0.22)}`
              : `0px 18px 44px ${alpha(nc.primary, 0.12)}`,
          borderColor: alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.24 : 0.65),
        },
        '&:active': { transform: 'translateY(-1px)' },
      }}
    >
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 4,
          backgroundImage: `linear-gradient(180deg, ${alpha(accent, 0.35)}, ${alpha(accent, 0.85)})`,
          opacity: theme.palette.mode === 'dark' ? 0.9 : 1,
        }}
      />
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: -60,
          background: `radial-gradient(520px 240px at 112% -10%, ${alpha(accent, theme.palette.mode === 'dark' ? 0.18 : 0.12)}, transparent 62%)`,
          pointerEvents: 'none',
        }}
      />
      <CardContent sx={{ p: { xs: 2, sm: 2.25 }, '&:last-child': { pb: { xs: 2, sm: 2.25 } }, position: 'relative' }}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Box
            aria-hidden
            sx={{
              width: 44,
              height: 44,
              borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
              display: 'grid',
              placeItems: 'center',
              backgroundImage: isDegraded
                ? `linear-gradient(145deg, ${alpha(theme.palette.error.main, 0.18)}, ${alpha(theme.palette.error.main, 0.06)})`
                : `linear-gradient(145deg, ${alpha(nc.primary_container, 0.55)}, ${alpha(nc.surface_container, 0.95)})`,
              border: `1px solid ${alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.16 : 0.45)}`,
              color: isDegraded ? theme.palette.error.main : nc.primary,
              boxShadow: `0 14px 30px ${alpha(nc.inverse_surface, theme.palette.mode === 'dark' ? 0.22 : 0.06)}`,
            }}
          >
            <IconForKind kind={kind} />
          </Box>

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 900, letterSpacing: '-0.01em' }}>
              {name}
            </Typography>

            <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mt: 0.75, flexWrap: 'wrap', rowGap: 0.75 }}>
              <Chip
                size="small"
                icon={<LanguageRounded sx={{ fontSize: 16 }} aria-hidden />}
                label={region}
                sx={{
                  height: 26,
                  fontWeight: 900,
                  borderRadius: 999,
                  bgcolor: alpha(nc.surface_container, 0.85),
                  border: `1px solid ${alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.18 : 0.45)}`,
                  '& .MuiChip-icon': { color: nc.on_surface_variant },
                }}
              />

              <Box sx={{ width: 4, height: 4, borderRadius: 999, bgcolor: alpha(nc.on_surface_variant, 0.35) }} />

              <Chip
                size="small"
                icon={<ScheduleRounded sx={{ fontSize: 16 }} aria-hidden />}
                label={`Uptime ${uptimeLabel}`}
                sx={{
                  height: 26,
                  fontWeight: 900,
                  borderRadius: 999,
                  bgcolor: isDegraded ? alpha(theme.palette.error.main, 0.12) : alpha(nc.surface_container, 0.85),
                  border: `1px solid ${alpha(isDegraded ? theme.palette.error.main : nc.outline_variant, isDegraded ? 0.35 : theme.palette.mode === 'dark' ? 0.18 : 0.45)}`,
                  color: isDegraded ? theme.palette.error.main : nc.on_surface_variant,
                  '& .MuiChip-icon': { color: isDegraded ? theme.palette.error.main : nc.on_surface_variant },
                }}
              />
            </Stack>
          </Box>

          <Stack direction="row" spacing={1.75} alignItems="center" sx={{ flexShrink: 0 }}>
            <Stack spacing={0.25} alignItems="flex-end" sx={{ display: { xs: 'none', sm: 'flex' } }}>
              <Typography variant="caption" sx={{ fontWeight: 900, color: nc.on_surface_variant }}>
                Latencia
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 900, color: isDegraded ? theme.palette.error.main : nc.on_surface }}>
                {latencyMs}ms
              </Typography>
            </Stack>

            <Box sx={{ display: { xs: 'none', md: 'block' } }}>
              <TrendPulse accent={accent} spark={spark} />
            </Box>

            {isDegraded ? (
              <WarningAmberRounded sx={{ fontSize: 26, color: theme.palette.error.main }} aria-label="Estado degradado" />
            ) : (
              <CheckCircleRounded sx={{ fontSize: 26, color: alpha(nc.primary, 0.85) }} aria-label="OK" />
            )}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  )
}
