'use client'

import { useId, useState } from 'react'

import CheckRounded from '@mui/icons-material/CheckRounded'
import LanguageOutlined from '@mui/icons-material/LanguageOutlined'
import IconButton from '@mui/material/IconButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Tooltip from '@mui/material/Tooltip'
import { alpha, useTheme } from '@mui/material/styles'

import { useTranslations } from '@/app/i18n/use-translations'
import { APP_LOCALE_IDS, LOCALE_LABELS, type AppLocaleId } from '@/app/i18n/locale'

export function LocaleMenu() {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t, locale, setLocale } = useTranslations()
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const open = Boolean(anchorEl)
  const menuId = useId()

  return (
    <>
      <Tooltip title={t('shell.locale.tooltip')} enterDelay={300}>
        <IconButton
          type="button"
          aria-label={t('shell.locale.aria')}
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
          <LanguageOutlined fontSize="small" aria-hidden />
        </IconButton>
      </Tooltip>

      <Menu
        id={menuId}
        anchorEl={anchorEl}
        open={open}
        onClose={() => setAnchorEl(null)}
        MenuListProps={{ 'aria-label': t('shell.locale.menu') }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              borderRadius: 3,
              border: `1px solid ${alpha(nc.outline_variant, 0.9)}`,
              boxShadow: theme.stitch.editorialShadow,
              minWidth: 200,
              bgcolor: nc.surface_container_lowest,
            },
          },
        }}
      >
        {APP_LOCALE_IDS.map((id) => (
          <MenuItem
            key={id}
            selected={id === locale}
            onClick={() => {
              setLocale(id as AppLocaleId)
              setAnchorEl(null)
            }}
          >
            <ListItemIcon sx={{ minWidth: 30, color: id === locale ? 'primary.main' : 'text.secondary' }}>
              {id === locale ? <CheckRounded fontSize="small" /> : null}
            </ListItemIcon>
            <ListItemText
              primary={LOCALE_LABELS[id]}
              primaryTypographyProps={{ variant: 'body2', fontWeight: id === locale ? 800 : 600 }}
            />
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}
