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

import type { AppThemeId } from '@/app/theme'
import { useThemeController } from '@/app/theme-context'

const THEME_LABELS: Record<AppThemeId, string> = {
  'cozy-light': 'Cozy Light',
  'slate-dark': 'Slate Dark',
  'midnight-indigo': 'Midnight Indigo',
}

export function ThemeMenu() {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { themeId, setThemeId } = useThemeController()
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const open = Boolean(anchorEl)

  const menuId = useId()

  return (
    <>
      <Tooltip title="Tema" enterDelay={300}>
        <IconButton
          type="button"
          aria-label="Cambiar tema"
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
        MenuListProps={{ 'aria-label': 'Selector de tema' }}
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
        {(Object.keys(THEME_LABELS) as AppThemeId[]).map((id) => (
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
              primary={THEME_LABELS[id]}
              primaryTypographyProps={{ variant: 'body2', fontWeight: id === themeId ? 800 : 600 }}
            />
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}

