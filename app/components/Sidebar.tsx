'use client'

import AdminPanelSettingsOutlined from '@mui/icons-material/AdminPanelSettingsOutlined'
import AnalyticsOutlined from '@mui/icons-material/AnalyticsOutlined'
import DashboardOutlined from '@mui/icons-material/DashboardOutlined'
import GroupOutlined from '@mui/icons-material/GroupOutlined'
import KeyboardDoubleArrowLeft from '@mui/icons-material/KeyboardDoubleArrowLeft'
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined'
import ShoppingBagOutlined from '@mui/icons-material/ShoppingBagOutlined'
import StorefrontOutlined from '@mui/icons-material/StorefrontOutlined'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Stack from '@mui/material/Stack'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import type { Theme } from '@mui/material/styles'
import { alpha, useTheme } from '@mui/material/styles'
import type { SvgIconProps } from '@mui/material/SvgIcon'
import { useCallback, useMemo, useState, type ComponentType, type ReactElement } from 'react'

import { useTranslations } from '@/app/i18n/use-translations'
import type { TranslationKey } from '@/app/i18n/messages/types'

/** Ancho rail expandido (equivalente a `w-64` en el diseño Stitch). */
export const SIDEBAR_WIDTH_EXPANDED_PX = 256
/** Ancho rail colapsado: solo iconos. */
export const SIDEBAR_WIDTH_COLLAPSED_PX = 72

/** Altura fila nav (evita saltos verticales al animar). */
const ROW_MIN_HEIGHT_PX = 48
/** Columna del icono: mismo ancho expandido / colapsado para que el glyph no se mueva. */
const ICON_TRACK_PX = 40
/** Padding horizontal interno del rail (marca + ítems alineados). */
const RAIL_INSET_PX = 16

const TRANSITION_PROPS = { easing: 'cubic-bezier(0.4, 0, 0.2, 1)', duration: 240 } as const

export const SIDEBAR_NAV_IDS = [
  'dashboard',
  'users',
  'products',
  'orders',
  'metrics',
  'admins',
] as const

export type SidebarNavId = (typeof SIDEBAR_NAV_IDS)[number]

type NavGroupId = 'manage' | 'system'

type NavDef = {
  id: SidebarNavId
  labelKey: TranslationKey
  Icon: ComponentType<SvgIconProps>
  group: NavGroupId
}

const MAIN_NAV: NavDef[] = [
  { id: 'dashboard', labelKey: 'shell.sidebar.nav.dashboard', Icon: DashboardOutlined, group: 'manage' },
  { id: 'users', labelKey: 'shell.sidebar.nav.users', Icon: GroupOutlined, group: 'manage' },
  { id: 'products', labelKey: 'shell.sidebar.nav.products', Icon: ShoppingBagOutlined, group: 'manage' },
  { id: 'orders', labelKey: 'shell.sidebar.nav.orders', Icon: ReceiptLongOutlined, group: 'manage' },
  { id: 'metrics', labelKey: 'shell.sidebar.nav.metrics', Icon: AnalyticsOutlined, group: 'manage' },
  { id: 'admins', labelKey: 'shell.sidebar.nav.admins', Icon: AdminPanelSettingsOutlined, group: 'system' },
]

const NAV_GROUP_ORDER: { id: NavGroupId; labelKey: TranslationKey }[] = [
  { id: 'manage', labelKey: 'shell.sidebar.groups.manage' },
  { id: 'system', labelKey: 'shell.sidebar.groups.system' },
]

export type SidebarProps = {
  activeItem?: SidebarNavId
  onNavigate?: (id: SidebarNavId) => void
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  /** Ítems de navegación a ocultar (p. ej. secciones solo para superadmin). */
  hiddenItems?: readonly SidebarNavId[]
  /** Oculta el botón de colapsar (p. ej. dentro de un Drawer temporal en mobile). */
  hideCollapseToggle?: boolean
}

function railTransition(theme: Theme, props: string | string[]) {
  return theme.transitions.create(props, TRANSITION_PROPS)
}

function navItemSx(theme: Theme, nc: Record<string, string>, selected: boolean) {
  const isDark = theme.palette.mode === 'dark'
  const selectedBg = alpha(theme.palette.primary.main, isDark ? 0.18 : 0.1)
  return {
    minHeight: ROW_MIN_HEIGHT_PX,
    py: 0,
    px: `${RAIL_INSET_PX}px`,
    justifyContent: 'flex-start',
    alignItems: 'center',
    borderRadius: 0,
    borderLeft: '4px solid',
    borderLeftColor: selected ? 'primary.main' : 'transparent',
    bgcolor: selected ? selectedBg : 'transparent',
    color: selected ? 'primary.main' : 'text.secondary',
    fontFamily: theme.typography.subtitle1.fontFamily,
    fontWeight: selected ? 800 : 700,
    letterSpacing: '-0.01em',
    transition: railTransition(theme, ['background-color', 'color', 'border-left-color']),
    '&:hover': {
      bgcolor: selected ? selectedBg : nc.surface_container,
      color: 'primary.main',
    },
    '&.Mui-selected': {
      bgcolor: selectedBg,
      color: 'primary.main',
      borderLeftColor: 'primary.main',
    },
    '&.Mui-selected:hover': {
      bgcolor: alpha(theme.palette.primary.main, isDark ? 0.24 : 0.14),
    },
  }
}

function footerActionSx(theme: Theme, nc: Record<string, string>) {
  return {
    minHeight: ROW_MIN_HEIGHT_PX,
    py: 0,
    px: `${RAIL_INSET_PX}px`,
    justifyContent: 'flex-start',
    alignItems: 'center',
    borderRadius: 0,
    borderLeft: '4px solid transparent',
    color: 'text.secondary',
    fontFamily: theme.typography.subtitle1.fontFamily,
    fontWeight: 700,
    transition: railTransition(theme, ['background-color', 'color']),
    '&:hover': {
      bgcolor: nc.surface_container,
      color: 'primary.main',
    },
  }
}

function labelSlotSx(theme: Theme, collapsed: boolean) {
  return {
    flex: collapsed ? '0 1 0%' : '1 1 auto',
    minWidth: 0,
    m: 0,
    overflow: 'hidden',
    opacity: collapsed ? 0 : 1,
    maxWidth: collapsed ? 0 : 220,
    transition: railTransition(theme, ['opacity', 'max-width']),
    pointerEvents: collapsed ? 'none' : 'auto',
    transitionDelay: collapsed ? '0ms' : '40ms',
    '& .MuiTypography-root': { margin: 0 },
  }
}

function wrapCollapsedTooltip(collapsed: boolean, title: string, node: ReactElement) {
  if (!collapsed) return node
  return (
    <Tooltip title={title} placement="right" arrow enterDelay={300}>
      {node}
    </Tooltip>
  )
}

const listItemIconSx = {
  minWidth: ICON_TRACK_PX,
  width: ICON_TRACK_PX,
  height: ICON_TRACK_PX,
  mr: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'inherit',
}

/**
 * Navigation rail del admin Bazaar: colapsable; iconos y paddings fijos para evitar saltos al animar.
 */
export function Sidebar({
  activeItem,
  onNavigate,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  hiddenItems,
  hideCollapseToggle = false,
}: SidebarProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()
  const [internalCollapsed, setInternalCollapsed] = useState(defaultCollapsed)
  const isControlled = collapsedProp !== undefined
  const collapsed = isControlled ? collapsedProp : internalCollapsed

  const setCollapsed = useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setInternalCollapsed(next)
      }
      onCollapsedChange?.(next)
    },
    [isControlled, onCollapsedChange],
  )

  const toggleCollapsed = useCallback(() => {
    setCollapsed(!collapsed)
  }, [collapsed, setCollapsed])

  const effectiveMain: SidebarNavId | undefined = activeItem ?? 'dashboard'

  const fire = (id: SidebarNavId) => {
    onNavigate?.(id)
  }

  const railWidth = collapsed ? SIDEBAR_WIDTH_COLLAPSED_PX : SIDEBAR_WIDTH_EXPANDED_PX

  const navGroups = useMemo(
    () =>
      NAV_GROUP_ORDER.map((group) => ({
        id: group.id,
        label: t(group.labelKey),
        items: MAIN_NAV.filter((n) => n.group === group.id && !hiddenItems?.includes(n.id)).map(
          ({ id, labelKey, Icon }) => ({ id, label: t(labelKey), Icon }),
        ),
      })).filter((group) => group.items.length > 0),
    [t, hiddenItems],
  )

  return (
    <Box
      component="aside"
      aria-label={t('shell.sidebar.ariaMain')}
      sx={{
        width: railWidth,
        minHeight: '100vh',
        height: '100%',
        bgcolor: nc.surface_container_low,
        display: 'flex',
        flexDirection: 'column',
        py: 4,
        zIndex: (t) => t.zIndex.drawer,
        transition: railTransition(theme, 'width'),
        overflow: 'hidden',
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        sx={{
          px: `${RAIL_INSET_PX}px`,
          minHeight: 72,
          mb: 3,
          flexShrink: 0,
        }}
      >
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: 1.5,
            backgroundImage: theme.stitch.mainCtaGradient,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: nc.on_primary,
            flexShrink: 0,
            boxShadow: `0 6px 16px -6px ${alpha(theme.palette.primary.main, 0.6)}`,
          }}
          aria-hidden
        >
          <StorefrontOutlined fontSize="small" />
        </Box>
        <Box
          sx={{
            ...labelSlotSx(theme, collapsed),
            ml: 2.25,
          }}
        >
          <Typography
            variant="h5"
            sx={{
              fontFamily: theme.typography.h1.fontFamily,
              fontWeight: 900,
              color: 'primary.main',
              textTransform: 'uppercase',
              letterSpacing: '-0.04em',
              lineHeight: 1,
              fontSize: '1.15rem',
              whiteSpace: 'nowrap',
            }}
          >
            Bazaar
          </Typography>
          <Typography
            sx={{
              mt: 0.5,
              fontFamily: theme.typography.subtitle1.fontFamily,
              fontSize: 10,
              fontWeight: 700,
              color: 'text.secondary',
              textTransform: 'uppercase',
              letterSpacing: '0.18em',
              whiteSpace: 'nowrap',
            }}
          >
            {t('shell.sidebar.tagline')}
          </Typography>
        </Box>
      </Stack>

      <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }} aria-label={t('shell.sidebar.ariaSections')}>
        {navGroups.map((group, groupIndex) => (
          <List
            key={group.id}
            disablePadding
            component="nav"
            aria-label={group.label}
            sx={{ mb: 1 }}
          >
            {collapsed ? (
              groupIndex > 0 ? (
                <Divider sx={{ mx: `${RAIL_INSET_PX}px`, my: 1, borderColor: 'divider' }} />
              ) : null
            ) : (
              <Typography
                component="span"
                sx={{
                  display: 'block',
                  px: `${RAIL_INSET_PX}px`,
                  pt: groupIndex > 0 ? 2 : 0,
                  pb: 0.75,
                  fontSize: 10,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.18em',
                  color: 'text.secondary',
                  opacity: 0.8,
                  whiteSpace: 'nowrap',
                }}
              >
                {group.label}
              </Typography>
            )}

            {group.items.map(({ id, label, Icon }) => {
              const selected = effectiveMain === id
              const btn = (
                <ListItemButton
                  selected={selected}
                  onClick={() => fire(id)}
                  aria-current={selected ? 'page' : undefined}
                  aria-label={collapsed ? label : undefined}
                  sx={navItemSx(theme, nc, selected)}
                >
                  <ListItemIcon sx={listItemIconSx}>
                    <Icon fontSize="small" aria-hidden />
                  </ListItemIcon>
                  <ListItemText
                    primary={label}
                    slotProps={{
                      primary: { fontWeight: 700, noWrap: true },
                    }}
                    sx={labelSlotSx(theme, collapsed)}
                  />
                </ListItemButton>
              )
              return (
                <ListItem key={id} disablePadding sx={{ display: 'block' }}>
                  {wrapCollapsedTooltip(collapsed, label, btn)}
                </ListItem>
              )
            })}
          </List>
        ))}
      </Box>

      {hideCollapseToggle ? null : (
      <List
        disablePadding
        component="nav"
        aria-label={t('shell.sidebar.ariaRailActions')}
        sx={{
          mt: 'auto',
          borderTop: (t) => `1px solid ${t.palette.divider}`,
          pt: 1,
        }}
      >
        <ListItem disablePadding sx={{ display: 'block' }}>
          {wrapCollapsedTooltip(
            collapsed,
            t('shell.sidebar.expandMenu'),
            <ListItemButton
              onClick={toggleCollapsed}
              aria-label={collapsed ? t('shell.sidebar.expandMenu') : undefined}
              sx={footerActionSx(theme, nc)}
            >
              <ListItemIcon sx={listItemIconSx}>
                <KeyboardDoubleArrowLeft
                  fontSize="small"
                  aria-hidden
                  sx={{
                    transition: railTransition(theme, 'transform'),
                    transform: collapsed ? 'rotate(180deg)' : 'rotate(0deg)',
                  }}
                />
              </ListItemIcon>
              <ListItemText
                primary={t('shell.sidebar.collapse')}
                slotProps={{ primary: { fontWeight: 700, noWrap: true } }}
                sx={labelSlotSx(theme, collapsed)}
              />
            </ListItemButton>,
          )}
        </ListItem>
      </List>
      )}
    </Box>
  )
}
