'use client'

import EditOutlined from '@mui/icons-material/EditOutlined'

import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'
import { withCacheBust } from '@/app/lib/ui/cache-bust'
import { softStatusChipColors } from '@/app/lib/ui/status-chip-colors'
import type { AdminUserProfileRow } from '@/app/lib/user-profiles-gateway-response'

export type ProfileViewProps = {
  profile: AdminUserProfileRow
  /** Etiqueta de rol ya traducida (Admin / Superadmin). */
  roleLabel: string
  /** `true` si el usuario es superadmin (resalta el chip de rol). */
  isSuperAdmin?: boolean
  onEditClick?: () => void
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase()
}

function formatDate(iso: string, locale: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(d)
}

export function ProfileView({ profile, roleLabel, isSuperAdmin = false, onEditClick }: ProfileViewProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t, intlLocale } = useTranslations()

  const fullName = `${profile.firstName} ${profile.lastName}`.trim() || profile.username
  const roleChip = softStatusChipColors(theme, isSuperAdmin ? 'brand' : 'info')
  const blocked = profile.adminStatus === 'blocked'
  const statusChip = softStatusChipColors(theme, blocked ? 'error' : 'success')

  const fields: Array<{ label: string; value: string; mono?: boolean }> = [
    { label: t('profile.fields.email'), value: profile.email?.trim() || '—' },
    { label: t('profile.fields.dni'), value: profile.dni || '—' },
    { label: t('profile.fields.location'), value: profile.location || '—' },
    { label: t('profile.fields.userId'), value: profile.userId || '—', mono: true },
    { label: t('profile.fields.profileId'), value: String(profile.id), mono: true },
  ]

  return (
    <Box
      component="section"
      aria-label={t('profile.title')}
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
        border: `1px solid ${alpha(nc.outline_variant, 0.65)}`,
        bgcolor: nc.surface_container_lowest,
        boxShadow: theme.stitch.editorialShadow,
        p: { xs: 2.5, sm: 3 },
        maxWidth: 640,
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2.25}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
      >
        <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0 }}>
          <Avatar
            src={withCacheBust(profile.imageUri, profile.updatedAt)}
            alt=""
            sx={{
              width: 72,
              height: 72,
              fontWeight: 800,
              fontSize: 26,
              bgcolor: alpha(theme.palette.primary.main, 0.12),
              color: 'primary.main',
            }}
          >
            {initials(fullName)}
          </Avatar>
          <Stack spacing={0.5} sx={{ minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.01em' }} noWrap>
              {fullName}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              @{profile.username}
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ pt: 0.25 }}>
              <Chip label={roleLabel} size="small" sx={{ fontWeight: 700, ...roleChip }} />
              <Chip
                label={blocked ? t('profile.status.blocked') : t('profile.status.active')}
                size="small"
                sx={{ fontWeight: 700, ...statusChip }}
              />
            </Stack>
          </Stack>
        </Stack>

        {onEditClick ? (
          <Button
            type="button"
            variant="outlined"
            color="primary"
            startIcon={<EditOutlined fontSize="small" aria-hidden />}
            onClick={onEditClick}
            sx={{ fontWeight: 700, flexShrink: 0 }}
          >
            {t('profile.edit')}
          </Button>
        ) : null}
      </Stack>

      <Divider sx={{ my: 2.5, borderColor: alpha(nc.outline_variant, 0.7) }} />

      <Stack spacing={1.75}>
        {fields.map((f) => (
          <Stack
            key={f.label}
            direction={{ xs: 'column', sm: 'row' }}
            spacing={{ xs: 0.25, sm: 2 }}
            justifyContent="space-between"
          >
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600, flexShrink: 0 }}>
              {f.label}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontWeight: 600,
                color: 'text.primary',
                textAlign: { sm: 'right' },
                wordBreak: 'break-all',
                ...(f.mono ? { fontFamily: 'monospace', fontSize: '0.82rem' } : null),
              }}
            >
              {f.value}
            </Typography>
          </Stack>
        ))}

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0, sm: 1.5 }} sx={{ pt: 0.5 }}>
          <Typography variant="caption" color="text.secondary">
            {t('profile.memberSince', { date: formatDate(profile.createdAt, intlLocale) })}
          </Typography>
          {profile.updatedAt ? (
            <Typography variant="caption" color="text.secondary">
              {t('profile.updatedAt', { date: formatDate(profile.updatedAt, intlLocale) })}
            </Typography>
          ) : null}
        </Stack>
      </Stack>
    </Box>
  )
}
