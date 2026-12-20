'use client'

import Popover from '@mui/material/Popover'
import { alpha } from '@mui/material/styles'
import { useCallback, useId, useState, type MouseEvent } from 'react'

import { defaultNotificationItems } from '@/app/components/notifications-types'
import type { NotificationListItem } from '@/app/components/notifications-types'
import { NotificationsButton } from '@/app/components/NotificationsButton'
import { NotificationsPanel } from '@/app/components/NotificationsPanel'

export type NotificationsMenuProps = {
  badgeBorderColor: string
  namedColors: Record<string, string>
  /** Si no se pasa, se usan las notificaciones de ejemplo del diseño. */
  items?: NotificationListItem[]
  /** Se llama al abrir el panel (p. ej. telemetría). */
  onNotificationsOpen?: () => void
  onMarkAllRead?: () => void
  onViewAll?: () => void
  onItemClick?: (id: string) => void
}

export function NotificationsMenu({
  badgeBorderColor,
  namedColors: nc,
  items: itemsProp,
  onNotificationsOpen,
  onMarkAllRead,
  onViewAll,
  onItemClick,
}: NotificationsMenuProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)
  const open = Boolean(anchorEl)
  const titleId = useId()
  const list = itemsProp ?? defaultNotificationItems

  const handleOpen = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget)
      onNotificationsOpen?.()
    },
    [onNotificationsOpen],
  )

  const handleClose = useCallback(() => {
    setAnchorEl(null)
  }, [])

  const handleMarkAllRead = useCallback(() => {
    onMarkAllRead?.()
  }, [onMarkAllRead])

  const handleViewAll = useCallback(() => {
    onViewAll?.()
    handleClose()
  }, [onViewAll, handleClose])

  const handleItemClick = useCallback(
    (id: string) => {
      onItemClick?.(id)
      handleClose()
    },
    [onItemClick, handleClose],
  )

  return (
    <>
      <NotificationsButton
        badgeBorderColor={badgeBorderColor}
        namedColors={nc}
        onClick={handleOpen}
        aria-expanded={open}
        aria-controls={open ? 'notifications-menu-popover' : undefined}
        hasUnread={list.length > 0}
      />

      <Popover
        id="notifications-menu-popover"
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
              minWidth: { xs: 'min(100vw - 24px, 360px)', sm: 360 },
              maxWidth: { xs: 'calc(100vw - 24px)', sm: 420 },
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
        <NotificationsPanel
          titleId={titleId}
          items={list}
          onMarkAllRead={handleMarkAllRead}
          onViewAll={handleViewAll}
          onItemClick={handleItemClick}
        />
      </Popover>
    </>
  )
}
