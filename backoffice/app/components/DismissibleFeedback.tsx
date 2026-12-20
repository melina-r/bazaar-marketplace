'use client'

import { useCallback, useEffect, useState } from 'react'

import CheckRounded from '@mui/icons-material/CheckRounded'
import CloseRounded from '@mui/icons-material/CloseRounded'
import InfoOutlined from '@mui/icons-material/InfoOutlined'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Theme } from '@mui/material/styles'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'

export type DismissibleFeedbackVariant = 'info' | 'success' | 'error'

export type DismissibleFeedbackProps = {
  variant: DismissibleFeedbackVariant
  title: string
  description?: string
  /** Modo controlado: si se define, el padre decide visibilidad vía `open`. */
  open?: boolean
  /** Valor inicial en modo no controlado (por defecto `true`). */
  defaultOpen?: boolean
  /**
   * Milisegundos hasta el cierre automático (llama a la misma lógica que el botón cerrar).
   * `0` u omitir: sin auto-cierre (solo se cierra con el botón).
   */
  autoHideAfterMs?: number
  onClose?: () => void
}

type VariantVisual = {
  pillBg: string
  iconCircleBg: string
  iconCircleColor: string
  role: 'alert' | 'status'
}

function variantVisuals(theme: Theme, variant: DismissibleFeedbackVariant): VariantVisual {
  const nc = theme.stitch.namedColors
  switch (variant) {
    case 'error':
      return {
        pillBg: nc.error_container,
        iconCircleBg: nc.error,
        iconCircleColor: nc.on_error,
        role: 'alert',
      }
    case 'success':
      return {
        pillBg: alpha(theme.palette.success.main, 0.12),
        iconCircleBg: theme.palette.success.main,
        iconCircleColor: theme.palette.success.contrastText,
        role: 'status',
      }
    case 'info':
      return {
        pillBg: alpha(theme.palette.info.main, 0.14),
        iconCircleBg: theme.palette.info.main,
        // `info.contrastText` es oscuro en este theme y pierde contraste sobre el
        // círculo sólido: derivamos el color legible según la luminancia del fondo.
        iconCircleColor: theme.palette.getContrastText(theme.palette.info.main),
        role: 'status',
      }
  }
}

function VariantGlyph({
  variant,
  color,
}: {
  variant: DismissibleFeedbackVariant
  color: string
}) {
  if (variant === 'error') {
    return (
      <Box
        component="span"
        aria-hidden
        sx={{
          fontFamily: 'inherit',
          fontWeight: 800,
          fontSize: 15,
          lineHeight: 1,
          color,
        }}
      >
        !
      </Box>
    )
  }
  if (variant === 'success') {
    return <CheckRounded sx={{ fontSize: 18, color }} aria-hidden />
  }
  return <InfoOutlined sx={{ fontSize: 18, color }} aria-hidden />
}

export function DismissibleFeedback({
  variant,
  title,
  description,
  open,
  defaultOpen = true,
  autoHideAfterMs = 0,
  onClose,
}: DismissibleFeedbackProps) {
  const theme = useTheme()
  const { t } = useTranslations()
  const isControlled = open !== undefined
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const visible = isControlled ? Boolean(open) : internalOpen

  const visuals = variantVisuals(theme, variant)

  const handleClose = useCallback(() => {
    if (!isControlled) setInternalOpen(false)
    onClose?.()
  }, [isControlled, onClose])

  useEffect(() => {
    if (!visible) return
    if (autoHideAfterMs <= 0) return
    const id = window.setTimeout(() => {
      handleClose()
    }, autoHideAfterMs)
    return () => window.clearTimeout(id)
  }, [autoHideAfterMs, handleClose, visible])

  if (!visible) return null

  return (
    <Paper
      elevation={0}
      role={visuals.role}
      aria-label={title}
      sx={{
        position: 'relative',
        bgcolor: 'background.paper',
        borderRadius: `${Math.max(bazaarStitchCardBorderRadiusPx, 14)}px`,
        boxShadow: theme.stitch.editorialShadow,
        border: `1px solid ${alpha(theme.stitch.namedColors.outline_variant, 0.85)}`,
        px: 2.25,
        py: 2,
        pr: 5,
      }}
    >
      <IconButton
        type="button"
        size="small"
        onClick={handleClose}
        aria-label={t('common.dismissNotice')}
        sx={{
          position: 'absolute',
          top: 8,
          right: 8,
          color: 'text.secondary',
          '&:hover': { bgcolor: alpha(theme.palette.text.primary, 0.06) },
        }}
      >
        <CloseRounded fontSize="small" />
      </IconButton>

      <Stack direction="row" spacing={2} alignItems="flex-start">
        <Box
          sx={{
            flexShrink: 0,
            alignSelf: 'stretch',
            minHeight: 56,
            px: 1.25,
            py: 1,
            borderRadius: 999,
            bgcolor: visuals.pillBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              bgcolor: visuals.iconCircleBg,
              color: visuals.iconCircleColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <VariantGlyph variant={variant} color={visuals.iconCircleColor} />
          </Box>
        </Box>

        <Stack spacing={0.75} sx={{ minWidth: 0, pt: 0.25, pr: 0.5 }}>
          <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary', pr: 3 }}>
            {title}
          </Typography>
          {description ? (
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55 }}>
              {description}
            </Typography>
          ) : null}
        </Stack>
      </Stack>
    </Paper>
  )
}
