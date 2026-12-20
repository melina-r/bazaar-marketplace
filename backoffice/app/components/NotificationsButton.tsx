'use client'

import NotificationsOutlined from '@mui/icons-material/NotificationsOutlined'
import Badge from '@mui/material/Badge'
import IconButton from '@mui/material/IconButton'
import { alpha } from '@mui/material/styles'
import { forwardRef } from 'react'

import { useTranslations } from '@/app/i18n/use-translations'

export type NotificationsButtonProps = {
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void
  /** Color del borde del punto (p. ej. fondo del header) para que funda con el fondo. */
  badgeBorderColor: string
  namedColors: Record<string, string>
  /** Si es false, no se muestra el punto de no leídas. */
  hasUnread?: boolean
  'aria-expanded'?: boolean
  'aria-controls'?: string
}

export const NotificationsButton = forwardRef<HTMLButtonElement, NotificationsButtonProps>(
  function NotificationsButton(
    {
      onClick,
      badgeBorderColor,
      namedColors: nc,
      hasUnread = true,
      'aria-expanded': ariaExpanded,
      'aria-controls': ariaControls,
    },
    ref,
  ) {
    const { t } = useTranslations()

    return (
      <Badge
        overlap="circular"
        variant="dot"
        invisible={!hasUnread}
        sx={{
          '& .MuiBadge-badge': {
            bgcolor: nc.error,
            border: `2px solid ${badgeBorderColor}`,
            minWidth: 10,
            height: 10,
          },
        }}
      >
        <IconButton
          ref={ref}
          type="button"
          onClick={onClick}
          aria-label={t('shell.notifications.aria')}
          aria-haspopup="dialog"
          aria-expanded={ariaExpanded}
          aria-controls={ariaControls}
          sx={{
            color: alpha(nc.on_surface, 0.55),
            '&:hover': { bgcolor: alpha(nc.surface_container, 0.75) },
          }}
        >
          <NotificationsOutlined sx={{ fontSize: 26 }} />
        </IconButton>
      </Badge>
    )
  },
)
