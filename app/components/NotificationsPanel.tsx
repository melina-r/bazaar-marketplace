'use client'

import AssessmentOutlined from '@mui/icons-material/AssessmentOutlined'
import ShoppingCartOutlined from '@mui/icons-material/ShoppingCartOutlined'
import WarningAmberOutlined from '@mui/icons-material/WarningAmberOutlined'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'
import { Fragment, type ReactElement } from 'react'

import type { NotificationCategory, NotificationListItem } from '@/app/components/notifications-types'
import { useTranslations } from '@/app/i18n/use-translations'

export type NotificationsPanelProps = {
  items: NotificationListItem[]
  onMarkAllRead?: () => void
  onViewAll?: () => void
  onItemClick?: (id: string) => void
  /** `aria-labelledby` del contenedor del panel (p. ej. id del título). */
  titleId: string
}

function categoryIcon(category: NotificationCategory, nc: Record<string, string>): { node: ReactElement; bg: string; fg: string } {
  switch (category) {
    case 'moderation':
      return {
        node: <WarningAmberOutlined sx={{ fontSize: 22 }} />,
        bg: nc.error_container,
        fg: nc.error,
      }
    case 'sales':
      return {
        node: <ShoppingCartOutlined sx={{ fontSize: 20 }} />,
        bg: alpha(nc.secondary_container, 0.95),
        fg: nc.secondary,
      }
    case 'system':
      return {
        node: <AssessmentOutlined sx={{ fontSize: 20 }} />,
        bg: alpha(nc.tertiary_fixed, 0.85),
        fg: nc.tertiary,
      }
  }
}

export function NotificationsPanel({
  items,
  onMarkAllRead,
  onViewAll,
  onItemClick,
  titleId,
}: NotificationsPanelProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()

  return (
    <Stack sx={{ minWidth: 0 }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ px: 2, pt: 2, pb: 1.5 }}
        spacing={1}
      >
        <Typography id={titleId} component="h2" variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
          {t('shell.notifications.title')}
        </Typography>
        <Button
          type="button"
          size="small"
          variant="text"
          onClick={() => onMarkAllRead?.()}
          sx={{
            flexShrink: 0,
            fontWeight: 700,
            textTransform: 'none',
            color: 'primary.main',
            minWidth: 0,
            px: 0.5,
            '&:hover': { bgcolor: alpha(nc.primary, 0.06) },
          }}
        >
          {t('shell.notifications.markAllRead')}
        </Button>
      </Stack>

      {items.length === 0 ? (
        <Box sx={{ px: 2, py: 4, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            {t('shell.notifications.empty')}
          </Typography>
        </Box>
      ) : (
        <List disablePadding dense sx={{ py: 0 }} component="ul">
          {items.map((item, index) => {
            const { node, bg, fg } = categoryIcon(item.category, nc)
            return (
              <Fragment key={item.id}>
                {index > 0 ? (
                  <Divider component="li" sx={{ borderColor: alpha(nc.outline_variant, 0.7), listStyle: 'none' }} />
                ) : null}
                <ListItem disablePadding component="li" sx={{ display: 'block' }}>
                  <ListItemButton
                    alignItems="flex-start"
                    onClick={() => onItemClick?.(item.id)}
                    sx={{
                      py: 1.5,
                      px: 2,
                      '&:hover': { bgcolor: alpha(nc.surface_container, 0.65) },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 52, mt: 0.25 }}>
                      <Avatar
                        variant="circular"
                        sx={{
                          width: 40,
                          height: 40,
                          bgcolor: bg,
                          color: fg,
                        }}
                      >
                        {node}
                      </Avatar>
                    </ListItemIcon>
                    <ListItemText
                      disableTypography
                      primary={
                        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', mb: 0.35 }}>
                          {item.title}
                        </Typography>
                      }
                      secondary={
                        <Stack spacing={0.75} sx={{ mt: 0.25 }}>
                          <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.45 }}>
                            {item.body}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{
                              color: alpha(nc.on_surface_variant, 0.85),
                              fontWeight: 600,
                              letterSpacing: '0.06em',
                              textTransform: 'uppercase',
                            }}
                          >
                            {item.timeLabel}
                          </Typography>
                        </Stack>
                      }
                    />
                  </ListItemButton>
                </ListItem>
              </Fragment>
            )
          })}
        </List>
      )}

      <Box
        sx={{
          mt: items.length ? 0 : 1,
          borderTop: `1px solid ${alpha(nc.outline_variant, 0.65)}`,
          bgcolor: nc.surface_container_high,
          px: 1,
          py: 1.25,
        }}
      >
        <Button
          type="button"
          fullWidth
          variant="text"
          onClick={() => onViewAll?.()}
          sx={{
            fontWeight: 700,
            textTransform: 'none',
            color: 'primary.main',
            py: 0.75,
            '&:hover': { bgcolor: alpha(nc.primary, 0.06) },
          }}
        >
          {t('shell.notifications.viewAll')}
        </Button>
      </Box>
    </Stack>
  )
}
