'use client'

import { useId, useState } from 'react'

import CheckRounded from '@mui/icons-material/CheckRounded'
import PaletteOutlined from '@mui/icons-material/PaletteOutlined'
import IconButton from '@mui/material/IconButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Tooltip from '@mui/material/Tooltip'
import { alpha, useTheme } from '@mui/material/styles'

import { useTranslations } from '@/app/i18n/use-translations'
import type { AppThemeId } from '@/app/theme'
import { useThemeController } from '@/app/theme-context'

const THEME_IDS: AppThemeId[] = ['cozy-light', 'slate-dark', 'midnight-indigo']

export function ThemeMenu() {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()
  const { themeId, setThemeId } = useThemeController()
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const open = Boolean(anchorEl)

  const menuId = useId()

  const themeLabelKey = {
    'cozy-light': 'shell.theme.cozyLight',
    'slate-dark': 'shell.theme.slateDark',
    'midnight-indigo': 'shell.theme.midnightIndigo',
  } as const

  return (
    <>
      <Tooltip title={t('shell.theme.tooltip')} enterDelay={300}>
        <IconButton
          type="button"
          aria-label={t('shell.theme.aria')}
          aria-haspopup="menu"
          aria-expanded={open ? 'true' : undefined}
          aria-controls={open ? menuId : undefined}
          onClick={(e) => setAnchorEl(e.currentTarget)}
          sx={{
            width: 40,
            height: 40,
            borderRadius: 999,
            border: `1px solid ${alpha(nc.outline_variant, 0.8)}`,
            bgcolor: alpha(nc.surface_container_lowest, 0.55),
            color: 'text.secondary',
            '&:hover': { bgcolor: alpha(nc.surface_container, 0.8) },
          }}
        >
          <PaletteOutlined fontSize="small" aria-hidden />
        </IconButton>
      </Tooltip>

      <Menu
        id={menuId}
        anchorEl={anchorEl}
        open={open}
        onClose={() => setAnchorEl(null)}
        MenuListProps={{ 'aria-label': t('shell.theme.menu') }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              borderRadius: 3,
              border: `1px solid ${alpha(nc.outline_variant, 0.9)}`,
              boxShadow: theme.stitch.editorialShadow,
              minWidth: 220,
              bgcolor: nc.surface_container_lowest,
            },
          },
        }}
      >
        {THEME_IDS.map((id) => (
          <MenuItem
            key={id}
            selected={id === themeId}
            onClick={() => {
              setThemeId(id)
              setAnchorEl(null)
            }}
          >
            <ListItemIcon sx={{ minWidth: 30, color: id === themeId ? 'primary.main' : 'text.secondary' }}>
              {id === themeId ? <CheckRounded fontSize="small" /> : null}
            </ListItemIcon>
            <ListItemText
              primary={t(themeLabelKey[id])}
              primaryTypographyProps={{ variant: 'body2', fontWeight: id === themeId ? 800 : 600 }}
            />
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}
