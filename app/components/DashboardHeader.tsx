'use client'

import SearchOutlined from '@mui/icons-material/SearchOutlined'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import InputAdornment from '@mui/material/InputAdornment'
import OutlinedInput from '@mui/material/OutlinedInput'
import Stack from '@mui/material/Stack'
import { alpha, useTheme } from '@mui/material/styles'

import type { NotificationListItem } from '@/app/components/notifications-types'
import { LocaleMenu } from '@/app/components/LocaleMenu'
import { NotificationsMenu } from '@/app/components/NotificationsMenu'
import { ThemeMenu } from '@/app/components/ThemeMenu'
import { UserMenu } from '@/app/components/UserMenu'
import { useTranslations } from '@/app/i18n/use-translations'

export type DashboardHeaderProps = {
  /** Si es `true`, muestra el buscador global (hoy desactivado en el shell hasta conectarlo al BFF). */
  showGlobalSearch?: boolean
  /** Texto del buscador (controlado opcionalmente con `searchValue`). */
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  userName?: string
  userRole?: string
  avatarSrc?: string
  /** Muestra los accesos a perfil/ajustes en el menú de usuario (oculto para superadmin). */
  showAccountLinks?: boolean
  /** Lista de notificaciones; si se omite, el menú usa datos de ejemplo. */
  notifications?: NotificationListItem[]
  onNotificationsClick?: () => void
  onMarkAllNotificationsRead?: () => void
  onViewAllNotifications?: () => void
  onNotificationItemClick?: (id: string) => void
  onProfileClick?: () => void
  onSettingsClick?: () => void
  onLogoutClick?: () => void
}

/**
 * Barra superior del panel: búsqueda, notificaciones, perfil y cierre de sesión.
 * La marca vive en la sidebar.
 */
export function DashboardHeader({
  showGlobalSearch = false,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  userName = 'Curador Jefe',
  userRole = 'Admin',
  avatarSrc,
  showAccountLinks = true,
  notifications,
  onNotificationsClick,
  onMarkAllNotificationsRead,
  onViewAllNotifications,
  onNotificationItemClick,
  onProfileClick,
  onSettingsClick,
  onLogoutClick,
}: DashboardHeaderProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()
  const resolvedSearchPlaceholder = searchPlaceholder ?? t('shell.header.searchPlaceholder')

  const headerBg = theme.palette.background.default

  return (
    <Box
      component="header"
      sx={{
        bgcolor: headerBg,
        /** Mismo gutter que el contenido principal (p. ej. `UsersTable` bajo `AdminShell`). */
        px: { xs: 2, sm: 3 },
        py: { xs: 1.5, sm: 2 },
      }}
    >
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={{ xs: 2, md: 2.5 }}
        alignItems={{ xs: 'stretch', md: 'center' }}
        justifyContent={showGlobalSearch ? 'space-between' : 'flex-end'}
        width="100%"
      >
        {showGlobalSearch ? (
          <Box
            sx={{
              width: { xs: '100%', md: 'min(46%, 520px)' },
              maxWidth: { md: 560 },
              flexShrink: 0,
              minWidth: 0,
            }}
          >
            <OutlinedInput
              placeholder={resolvedSearchPlaceholder}
              value={searchValue}
              onChange={(e) => onSearchChange?.(e.target.value)}
              inputProps={{ 'aria-label': t('shell.header.searchAria') }}
              fullWidth
              size="medium"
              startAdornment={
                <InputAdornment position="start">
                  <SearchOutlined sx={{ color: 'text.secondary', fontSize: 22 }} aria-hidden />
                </InputAdornment>
              }
              sx={{
                borderRadius: 999,
                bgcolor: nc.surface_container,
                fontFamily: theme.typography.fontFamily,
                '& .MuiOutlinedInput-input': {
                  py: 1.1,
                  typography: 'body2',
                  '&::placeholder': {
                    color: alpha(nc.on_surface_variant, 0.72),
                    opacity: 1,
                  },
                },
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: alpha(nc.outline_variant, 0.55),
                },
                '&:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: alpha(nc.outline_variant, 0.85),
                },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                  borderColor: alpha(nc.outline, 0.65),
                  borderWidth: '1px',
                },
              }}
            />
          </Box>
        ) : null}

        <Stack
          direction="row"
          spacing={{ xs: 1.25, sm: 1.75 }}
          alignItems="center"
          justifyContent={{ xs: 'space-between', md: 'flex-end' }}
          flexShrink={0}
        >
          <NotificationsMenu
            badgeBorderColor={headerBg}
            namedColors={nc}
            items={notifications}
            onNotificationsOpen={onNotificationsClick}
            onMarkAllRead={onMarkAllNotificationsRead}
            onViewAll={onViewAllNotifications}
            onItemClick={onNotificationItemClick}
          />

          <ThemeMenu />

          <LocaleMenu />

          <Divider orientation="vertical" flexItem sx={{ borderColor: nc.outline_variant, display: { xs: 'none', sm: 'block' } }} />

          <UserMenu
            userName={userName}
            userRole={userRole}
            avatarSrc={avatarSrc}
            showAccountLinks={showAccountLinks}
            onProfileClick={onProfileClick}
            onSettingsClick={onSettingsClick}
            onLogoutClick={onLogoutClick}
          />
        </Stack>
      </Stack>
    </Box>
  )
}
