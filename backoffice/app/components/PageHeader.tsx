'use client'

import type { ReactNode } from 'react'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

export type PageHeaderProps = {
  /** Etiqueta breve sobre el título (uppercase con acento). */
  eyebrow?: string
  title: string
  subtitle?: string
  /** Acciones a la derecha (botones, etc.). Se apilan debajo en mobile. */
  actions?: ReactNode
  /** Tag semántico del título (por defecto `h2`; usar `h1` en páginas raíz). */
  titleComponent?: 'h1' | 'h2'
}

/**
 * Encabezado de sección unificado: eyebrow + título + subtítulo + acciones opcionales.
 * Da jerarquía y consistencia a todas las pantallas del backoffice.
 */
export function PageHeader({ eyebrow, title, subtitle, actions, titleComponent = 'h2' }: PageHeaderProps) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      alignItems={{ xs: 'flex-start', sm: 'flex-end' }}
      justifyContent="space-between"
      sx={{ width: '100%' }}
    >
      <Stack spacing={1} sx={{ minWidth: 0 }}>
        {eyebrow ? (
          <Typography
            component="span"
            sx={{
              display: 'block',
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.2em',
              color: 'primary.main',
            }}
          >
            {eyebrow}
          </Typography>
        ) : null}
        <Typography
          component={titleComponent}
          variant="h4"
          sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.03em' }}
        >
          {title}
        </Typography>
        {subtitle ? (
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 560 }}>
            {subtitle}
          </Typography>
        ) : null}
      </Stack>
      {actions ? <Box sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'flex-end' } }}>{actions}</Box> : null}
    </Stack>
  )
}
