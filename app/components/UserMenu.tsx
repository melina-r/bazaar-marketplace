'use client'

import LogoutOutlined from '@mui/icons-material/LogoutOutlined'
import PersonOutline from '@mui/icons-material/PersonOutline'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import MenuItem from '@mui/material/MenuItem'
import MenuList from '@mui/material/MenuList'
import Popover from '@mui/material/Popover'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'
import { useCallback, useId, useMemo, useState, type MouseEvent } from 'react'

import { useTranslations } from '@/app/i18n/use-translations'

export type UserMenuProps = {
  userName: string
  userRole: string
  avatarSrc?: string
  /** Muestra los accesos a perfil y ajustes (ocultos para superadmin: no tiene perfil de marketplace). */
  showAccountLinks?: boolean
  /** Muestra el acceso a ajustes (edición de perfil). Por defecto coincide con `showAccountLinks`. */
  showSettingsLink?: boolean
  onProfileClick?: () => void
  onSettingsClick?: () => void
  onLogoutClick?: () => void
}

export function UserMenu({
  userName,
  userRole,
  avatarSrc,
  showAccountLinks = true,
  showSettingsLink,
  onProfileClick,
  onSettingsClick,
  onLogoutClick,
}: UserMenuProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()

  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)
  const open = Boolean(anchorEl)
  const titleId = useId()

  const initials = useMemo(() => {
    const parts = userName.trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return '?'
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    const a = parts[0][0] ?? ''
    const b = parts[parts.length - 1][0] ?? ''
    return `${a}${b}`.toUpperCase()
  }, [userName])

  const handleOpen = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget)
  }, [])

  const handleClose = useCallback(() => {
    setAnchorEl(null)
  }, [])

  const run = useCallback(
    (fn?: () => void) => {
      fn?.()
      handleClose()
    },
    [handleClose],
  )

  const resolvedShowSettingsLink = showSettingsLink ?? showAccountLinks

  return (
    <>
      <Box
        component="button"
        type="button"
        onClick={handleOpen}
        aria-label={t('shell.userMenu.aria')}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? 'user-menu-popover' : undefined}
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: { xs: 0, md: 1.25 },
          pl: { xs: 0.5, md: 1.25 },
          pr: 0.5,
          py: 0.5,
          borderRadius: 999,
          border: `1px solid ${alpha(nc.outline_variant, 0.7)}`,
          bgcolor: alpha(nc.surface_container_low, 0.85),
          cursor: 'pointer',
          textAlign: 'left',
          '&:hover': { bgcolor: alpha(nc.surface_container, 0.9) },
        }}
      >
        <Stack spacing={0.1} sx={{ minWidth: 0, display: { xs: 'none', md: 'flex' } }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.1 }} noWrap>
            {userName}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, lineHeight: 1.1 }} noWrap>
            {userRole}
          </Typography>
        </Stack>
        <Avatar
          src={avatarSrc}
          alt=""
          sx={{
            width: 38,
            height: 38,
            fontWeight: 800,
            bgcolor: alpha(nc.primary, 0.12),
            color: 'primary.main',
          }}
        >
          {initials}
        </Avatar>
      </Box>

      <Popover
        id="user-menu-popover"
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            'aria-labelledby': titleId,
            elevation: 0,
            sx: {
              mt: 1,
              minWidth: 280,
              borderRadius: 2.5,
              border: `1px solid ${alpha(nc.outline_variant, 0.85)}`,
              boxShadow: `0 16px 40px ${alpha(nc.inverse_surface, 0.12)}`,
              bgcolor: nc.surface_container_lowest,
              overflow: 'hidden',
            },
          },
        }}
        disableScrollLock
        marginThreshold={8}
      >
        <Box sx={{ px: 2, pt: 2, pb: 1.25 }}>
          <Typography id={titleId} variant="subtitle1" sx={{ fontWeight: 900, color: 'text.primary', lineHeight: 1.1 }}>
            {userName}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
            {userRole}
          </Typography>
        </Box>

        {showAccountLinks ? (
          <>
            <MenuList dense disablePadding>
              <MenuItem onClick={() => run(onProfileClick)} sx={{ py: 1.1, px: 2 }}>
                <PersonOutline sx={{ mr: 1.25, color: alpha(nc.on_surface_variant, 0.8) }} />
                {t('shell.userMenu.profile')}
              </MenuItem>
              {resolvedShowSettingsLink ? (
                <MenuItem onClick={() => run(onSettingsClick)} sx={{ py: 1.1, px: 2 }}>
                  <SettingsOutlined sx={{ mr: 1.25, color: alpha(nc.on_surface_variant, 0.8) }} />
                  {t('shell.userMenu.settings')}
                </MenuItem>
              ) : null}
            </MenuList>

            <Divider sx={{ borderColor: alpha(nc.outline_variant, 0.7) }} />
          </>
        ) : null}

        <MenuList dense disablePadding>
          <MenuItem onClick={() => run(onLogoutClick)} sx={{ py: 1.2, px: 2, color: 'primary.main', fontWeight: 800 }}>
            <LogoutOutlined sx={{ mr: 1.25 }} />
            {t('shell.userMenu.logout')}
          </MenuItem>
        </MenuList>
      </Popover>
    </>
  )
}

