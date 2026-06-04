'use client'

import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded'
import CreditCardRounded from '@mui/icons-material/CreditCardRounded'
import FavoriteRounded from '@mui/icons-material/FavoriteRounded'
import HubRounded from '@mui/icons-material/HubRounded'
import Inventory2Rounded from '@mui/icons-material/Inventory2Rounded'
import LanguageRounded from '@mui/icons-material/LanguageRounded'
import PeopleRounded from '@mui/icons-material/PeopleRounded'
import ReceiptLongRounded from '@mui/icons-material/ReceiptLongRounded'
import ScheduleRounded from '@mui/icons-material/ScheduleRounded'
import ShoppingCartRounded from '@mui/icons-material/ShoppingCartRounded'
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, lighten, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { TrendPulse } from '@/app/components/dashboard/TrendPulse'
import { useTranslations } from '@/app/i18n/use-translations'

export type MicroserviceHealth = 'ok' | 'degraded'

export type MicroserviceKind = 'gateway' | 'catalog' | 'profiles' | 'carts' | 'wishlist' | 'payments' | 'orders'

function showRegionChip(region: string | undefined): region is string {
  const t = (region ?? '').trim()
  if (t === '' || t === '—' || t === '-') return false
  return true
}

export type MicroserviceStatusCardProps = {
  kind: MicroserviceKind
  name: string
  /** Región / despliegue (opcional; si no hay dato útil, no se muestra el chip con globo). */
  region?: string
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
    case 'catalog':
      return <Inventory2Rounded sx={sx} aria-hidden />
    case 'profiles':
      return <PeopleRounded sx={sx} aria-hidden />
    case 'carts':
      return <ShoppingCartRounded sx={sx} aria-hidden />
    case 'wishlist':
      return <FavoriteRounded sx={sx} aria-hidden />
    case 'payments':
      return <CreditCardRounded sx={sx} aria-hidden />
    case 'orders':
      return <ReceiptLongRounded sx={sx} aria-hidden />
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
  const { t } = useTranslations()
  const nc = theme.stitch.namedColors

  const isDegraded = health === 'degraded'
  const accent = isDegraded ? theme.palette.error.main : nc.primary
  // En themes oscuros, el rojo base (#ba1a1a) sobre fondo oscuro pierde contraste:
  // para texto/íconos de estado degradado usamos un rojo aclarado y legible.
  const errorText = theme.palette.mode === 'dark' ? lighten(theme.palette.error.main, 0.45) : theme.palette.error.main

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
              color: isDegraded ? errorText : nc.primary,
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
              {showRegionChip(region) ? (
                <>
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
                </>
              ) : null}

              <Chip
                size="small"
                icon={<ScheduleRounded sx={{ fontSize: 16 }} aria-hidden />}
                label={`${t('dashboard.microservices.uptimePrefix')} ${uptimeLabel}`}
                sx={{
                  height: 26,
                  fontWeight: 900,
                  borderRadius: 999,
                  bgcolor: isDegraded ? alpha(theme.palette.error.main, 0.12) : alpha(nc.surface_container, 0.85),
                  border: `1px solid ${alpha(isDegraded ? theme.palette.error.main : nc.outline_variant, isDegraded ? 0.35 : theme.palette.mode === 'dark' ? 0.18 : 0.45)}`,
                  color: isDegraded ? errorText : nc.on_surface_variant,
                  '& .MuiChip-icon': { color: isDegraded ? errorText : nc.on_surface_variant },
                }}
              />
            </Stack>
          </Box>

          <Stack direction="row" spacing={1.75} alignItems="center" sx={{ flexShrink: 0 }}>
            <Stack spacing={0.25} alignItems="flex-end" sx={{ display: { xs: 'none', sm: 'flex' } }}>
              <Typography variant="caption" sx={{ fontWeight: 900, color: nc.on_surface_variant }}>
                {t('dashboard.microservices.latency')}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 900, color: isDegraded ? errorText : nc.on_surface }}>
                {latencyMs}ms
              </Typography>
            </Stack>

            <Box sx={{ display: { xs: 'none', md: 'block' } }}>
              <TrendPulse accent={accent} spark={spark} />
            </Box>

            {isDegraded ? (
              <WarningAmberRounded
                sx={{ fontSize: 26, color: errorText }}
                aria-label={t('dashboard.microservices.healthDegradedAria')}
              />
            ) : (
              <CheckCircleRounded
                sx={{ fontSize: 26, color: alpha(nc.primary, 0.85) }}
                aria-label={t('dashboard.microservices.healthOkAria')}
              />
            )}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  )
}

export type MicroserviceStatusCardSkeletonProps = {
  /** Texto accesible, p. ej. nombre del servicio. */
  serviceLabel: string
}

/** Placeholder con la misma silueta que la tarjeta mientras llega el probe. */
export function MicroserviceStatusCardSkeleton({ serviceLabel }: MicroserviceStatusCardSkeletonProps) {
  const theme = useTheme()
  const { t } = useTranslations()
  const nc = theme.stitch.namedColors
  const accent = nc.primary

  return (
    <Card
      aria-busy
      aria-label={t('dashboard.microservices.loadingServiceAria', { name: serviceLabel })}
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx * 1.25}px`,
        border: `1px solid ${alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.18 : 0.55)}`,
        position: 'relative',
        overflow: 'hidden',
        bgcolor: nc.surface_container_lowest,
        backgroundImage: `linear-gradient(180deg, ${alpha(nc.surface_container_lowest, 0.98)}, ${alpha(nc.surface_container_low, 0.55)})`,
        boxShadow: theme.stitch.editorialShadow,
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
          backgroundImage: `linear-gradient(180deg, ${alpha(accent, 0.2)}, ${alpha(accent, 0.45)})`,
          opacity: theme.palette.mode === 'dark' ? 0.85 : 1,
        }}
      />
      <CardContent sx={{ p: { xs: 2, sm: 2.25 }, '&:last-child': { pb: { xs: 2, sm: 2.25 } }, position: 'relative' }}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Skeleton
            variant="rounded"
            width={44}
            height={44}
            sx={{ borderRadius: `${bazaarStitchCardBorderRadiusPx}px`, flexShrink: 0 }}
            animation="wave"
          />

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Skeleton variant="text" width="62%" height={28} animation="wave" sx={{ maxWidth: 280, borderRadius: 1 }} />
            <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mt: 0.75, flexWrap: 'wrap', rowGap: 0.75 }}>
              <Skeleton variant="rounded" width={92} height={26} sx={{ borderRadius: 999 }} animation="wave" />
              <Skeleton variant="rounded" width={138} height={26} sx={{ borderRadius: 999 }} animation="wave" />
            </Stack>
          </Box>

          <Stack direction="row" spacing={1.75} alignItems="center" sx={{ flexShrink: 0 }}>
            <Stack spacing={0.35} alignItems="flex-end" sx={{ display: { xs: 'none', sm: 'flex' } }}>
              <Skeleton width={56} height={14} animation="wave" />
              <Skeleton width={44} height={22} animation="wave" />
            </Stack>

            <Skeleton
              variant="rounded"
              width={72}
              height={22}
              sx={{ display: { xs: 'none', md: 'block' }, borderRadius: 1 }}
              animation="wave"
            />

            <Skeleton variant="circular" width={26} height={26} animation="wave" />
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  )
}
