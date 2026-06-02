'use client'

import { useMemo } from 'react'

import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import {
  productDetailSectionSx,
  productDetailSectionTitleSx,
  productDetailSubsectionLabelSx,
} from '@/app/components/product-detail/product-detail-section'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'
import { dateFromGatewayAdminIso } from '@/app/lib/gateway/date-from-gateway-admin-iso'
import type { SellerProfileSummary } from '@/app/lib/products/product-seller-profiles'

const AVATAR_SIZE = 64

export type ProductSellerInfoProps = {
  sellerId?: string
  profile?: SellerProfileSummary | null
  loading?: boolean
  loadError?: boolean
  embedded?: boolean
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return (parts[0][0] ?? '?').toUpperCase()
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase()
}

function formatMemberSince(iso: string | undefined, locale: string): string | null {
  const s = iso?.trim()
  if (!s) return null
  const d = dateFromGatewayAdminIso(s)
  if (Number.isNaN(d.getTime())) return null
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(d)
}

type SellerMetaItem = { label: string; value: string }

function SellerMetaGrid({ items }: { items: SellerMetaItem[] }) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  if (items.length === 0) return null

  return (
    <Stack
      spacing={1.25}
      sx={{
        width: '100%',
        p: 1.5,
        borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
        border: `1px solid ${alpha(nc.outline_variant, 0.45)}`,
        bgcolor: alpha(nc.surface_container, 0.35),
      }}
    >
      {items.map((item) => (
        <Box key={item.label} sx={{ minWidth: 0 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', mb: 0.25 }}
          >
            {item.label}
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.45, wordBreak: 'break-word' }}>
            {item.value}
          </Typography>
        </Box>
      ))}
    </Stack>
  )
}

export function ProductSellerInfo({
  sellerId,
  profile,
  loading = false,
  loadError = false,
  embedded = false,
}: ProductSellerInfoProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t, intlLocale } = useTranslations()
  const id = sellerId?.trim()

  const memberSinceLabel = useMemo(
    () => formatMemberSince(profile?.memberSince, intlLocale),
    [profile?.memberSince, intlLocale],
  )

  if (!id) return null

  const displayName =
    profile?.displayName ??
    (loadError ? t('products.detail.seller.unavailable') : t('products.detail.seller.profileFallback', { id }))
  const profileIdLabel = profile?.profileId != null ? String(profile.profileId) : id

  const metaItems: SellerMetaItem[] = []
  if (profile?.email) metaItems.push({ label: t('products.detail.seller.meta.email'), value: profile.email })
  if (profile?.location) metaItems.push({ label: t('products.detail.seller.meta.location'), value: profile.location })
  if (profile?.dni) metaItems.push({ label: t('products.detail.seller.meta.dni'), value: profile.dni })
  if (memberSinceLabel) metaItems.push({ label: t('products.detail.seller.meta.memberSince'), value: memberSinceLabel })

  const body = (
    <Stack spacing={1.75} sx={{ width: '100%' }}>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ width: '100%' }}>
        {loading ? (
          <CircularProgress size={AVATAR_SIZE} aria-label={t('products.detail.seller.loading')} sx={{ flexShrink: 0 }} />
        ) : (
          <Avatar
            src={profile?.avatarUrl}
            alt=""
            sx={{
              width: AVATAR_SIZE,
              height: AVATAR_SIZE,
              flexShrink: 0,
              fontWeight: 800,
              fontSize: 22,
              bgcolor: alpha(nc.secondary_container, 0.95),
              color: nc.on_secondary_fixed_variant,
            }}
          >
            {initials(displayName)}
          </Avatar>
        )}

        <Stack spacing={0.35} minWidth={0} sx={{ flex: 1 }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              {displayName}
            </Typography>
            {profile?.adminStatus === 'blocked' ? (
              <Chip
                size="small"
                label={t('products.detail.seller.accountBlocked')}
                color="error"
                variant="outlined"
                sx={{ height: 22, fontWeight: 800, fontSize: 11 }}
              />
            ) : null}
          </Stack>
          {profile?.username ? (
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
              @{profile.username}
            </Typography>
          ) : null}
        </Stack>
      </Stack>

      <SellerMetaGrid items={metaItems} />

      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, lineHeight: 1.45 }}>
        {t('products.detail.seller.profileId', { id: profileIdLabel })}
        {profile?.userId && profile.userId !== id ? ` · ${t('products.detail.seller.uid', { id: profile.userId })}` : null}
      </Typography>
    </Stack>
  )

  if (embedded) {
    return (
      <Stack spacing={1.5} sx={{ width: '100%', flex: 1, minHeight: 0, justifyContent: 'flex-end' }}>
        <Typography component="span" sx={productDetailSubsectionLabelSx(theme)}>
          {t('products.detail.seller.title')}
        </Typography>
        {body}
      </Stack>
    )
  }

  return (
    <Stack spacing={1.75} sx={{ ...productDetailSectionSx(theme), width: '100%' }}>
      <Typography component="h2" variant="subtitle1" sx={productDetailSectionTitleSx(theme)}>
        {t('products.detail.seller.title')}
      </Typography>
      {body}
    </Stack>
  )
}
