'use client'

import { memo } from 'react'

import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded'
import CreditCardRounded from '@mui/icons-material/CreditCardRounded'
import FavoriteRounded from '@mui/icons-material/FavoriteRounded'
import HubRounded from '@mui/icons-material/HubRounded'
import Inventory2Rounded from '@mui/icons-material/Inventory2Rounded'
import NotificationsRounded from '@mui/icons-material/NotificationsRounded'
import PeopleRounded from '@mui/icons-material/PeopleRounded'
import RateReviewRounded from '@mui/icons-material/RateReviewRounded'
import ReceiptLongRounded from '@mui/icons-material/ReceiptLongRounded'
import ShoppingCartRounded from '@mui/icons-material/ShoppingCartRounded'
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded'
import Box from '@mui/material/Box'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, lighten, useTheme } from '@mui/material/styles'

import { useTranslations } from '@/app/i18n/use-translations'

export type MicroserviceHealth = 'ok' | 'degraded'

export type MicroserviceKind =
  | 'gateway'
  | 'catalog'
  | 'profiles'
  | 'carts'
  | 'wishlist'
  | 'payments'
  | 'orders'
  | 'reviews'
  | 'notifications'

export type MicroserviceStatusCardProps = {
  kind: MicroserviceKind
  name: string
  region?: string
  uptimeLabel: string
  latencyMs: number
  health: MicroserviceHealth
  spark?: number[]
}

function IconForKind({ kind }: { kind: MicroserviceKind }) {
  const sx = { fontSize: 18 }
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
    case 'reviews':
      return <RateReviewRounded sx={sx} aria-hidden />
    case 'notifications':
      return <NotificationsRounded sx={sx} aria-hidden />
    default:
      return <HubRounded sx={sx} aria-hidden />
  }
}

export const MicroserviceStatusCard = memo(function MicroserviceStatusCard({
  kind,
  name,
  uptimeLabel,
  latencyMs,
  health,
}: MicroserviceStatusCardProps) {
  const theme = useTheme()
  const { t } = useTranslations()
  const nc = theme.stitch.namedColors

  const isDegraded = health === 'degraded'
  const accent = isDegraded ? theme.palette.error.main : nc.primary
  const errorText = theme.palette.mode === 'dark' ? lighten(theme.palette.error.main, 0.45) : theme.palette.error.main

  return (
    <Stack
      direction="row"
      spacing={1.25}
      alignItems="center"
      sx={{
        px: 1.5,
        py: 1,
        minHeight: 44,
        borderRadius: 1.5,
        transition: 'background-color 140ms ease',
        '&:hover': {
          bgcolor: alpha(nc.surface_container, theme.palette.mode === 'dark' ? 0.35 : 0.55),
        },
      }}
    >
      <Box
        aria-hidden
        sx={{
          width: 30,
          height: 30,
          borderRadius: 1.25,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
          bgcolor: alpha(isDegraded ? theme.palette.error.main : nc.primary, theme.palette.mode === 'dark' ? 0.16 : 0.1),
          color: isDegraded ? errorText : nc.primary,
          border: `1px solid ${alpha(isDegraded ? theme.palette.error.main : nc.outline_variant, isDegraded ? 0.35 : 0.35)}`,
        }}
      >
        <IconForKind kind={kind} />
      </Box>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" noWrap sx={{ fontWeight: 800, letterSpacing: '-0.01em' }}>
          {name}
        </Typography>
        <Typography
          variant="caption"
          noWrap
          sx={{
            fontWeight: 700,
            color: isDegraded ? errorText : nc.on_surface_variant,
          }}
        >
          {uptimeLabel}
        </Typography>
      </Box>

      <Typography
        variant="caption"
        sx={{
          fontWeight: 900,
          fontVariantNumeric: 'tabular-nums',
          color: isDegraded ? errorText : nc.on_surface,
          flexShrink: 0,
          minWidth: 44,
          textAlign: 'right',
        }}
      >
        {latencyMs}ms
      </Typography>

      {isDegraded ? (
        <WarningAmberRounded
          sx={{ fontSize: 20, color: errorText, flexShrink: 0 }}
          aria-label={t('dashboard.microservices.healthDegradedAria')}
        />
      ) : (
        <CheckCircleRounded
          sx={{ fontSize: 20, color: alpha(accent, 0.85), flexShrink: 0 }}
          aria-label={t('dashboard.microservices.healthOkAria')}
        />
      )}
    </Stack>
  )
})

export type MicroserviceStatusCardSkeletonProps = {
  serviceLabel: string
}

export function MicroserviceStatusCardSkeleton({ serviceLabel }: MicroserviceStatusCardSkeletonProps) {
  const { t } = useTranslations()

  return (
    <Stack
      aria-busy
      aria-label={t('dashboard.microservices.loadingServiceAria', { name: serviceLabel })}
      direction="row"
      spacing={1.25}
      alignItems="center"
      sx={{ px: 1.5, py: 1, minHeight: 44 }}
    >
      <Skeleton variant="rounded" width={30} height={30} sx={{ borderRadius: 1.25, flexShrink: 0 }} animation="wave" />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Skeleton variant="text" width="55%" height={18} animation="wave" />
        <Skeleton variant="text" width="38%" height={14} animation="wave" />
      </Box>
      <Skeleton variant="text" width={36} height={16} animation="wave" />
      <Skeleton variant="circular" width={20} height={20} animation="wave" />
    </Stack>
  )
}
