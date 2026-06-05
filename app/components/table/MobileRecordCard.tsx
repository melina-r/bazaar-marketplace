'use client'

import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'
import type { ReactNode } from 'react'

export type MobileRecordField = {
  label: string
  value: ReactNode
  /** Si `true`, la etiqueta va arriba y el valor debajo (para valores largos: ids, emails). */
  stacked?: boolean
}

export type MobileRecordCardProps = {
  /** Cabecera de ancho completo (p. ej. avatar + nombre, o id + estado). */
  header: ReactNode
  /** Pares etiqueta/valor mostrados como mini "definition list". */
  fields?: MobileRecordField[]
  /** Acciones al pie (botones). */
  actions?: ReactNode
}

/**
 * Tarjeta para representar una fila de tabla en mobile (patrón "table → cards").
 * Evita el scroll horizontal: cada registro se apila verticalmente y es legible.
 */
export function MobileRecordCard({ header, fields, actions }: MobileRecordCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: 3,
        border: `1px solid ${nc.outline_variant}`,
        bgcolor: nc.surface_container_lowest,
        boxShadow: theme.stitch.editorialShadow,
        p: 2,
      }}
    >
      <Stack spacing={1.5}>
        <Box sx={{ minWidth: 0 }}>{header}</Box>

        {fields && fields.length > 0 ? (
          <Stack spacing={1} sx={{ pt: 1.5, borderTop: `1px solid ${alpha(nc.outline_variant, 0.7)}` }}>
            {fields.map((field) => (
              <Stack
                key={field.label}
                direction={field.stacked ? 'column' : 'row'}
                spacing={field.stacked ? 0.25 : 1.5}
                alignItems={field.stacked ? 'flex-start' : 'center'}
                justifyContent="space-between"
              >
                <Typography
                  variant="overline"
                  sx={{
                    fontSize: 10,
                    letterSpacing: '0.1em',
                    fontWeight: 800,
                    lineHeight: 1.4,
                    color: nc.on_surface_variant,
                    flexShrink: 0,
                  }}
                >
                  {field.label}
                </Typography>
                <Box
                  sx={{
                    minWidth: 0,
                    maxWidth: field.stacked ? '100%' : '68%',
                    textAlign: field.stacked ? 'left' : 'right',
                    wordBreak: 'break-word',
                  }}
                >
                  {typeof field.value === 'string' || typeof field.value === 'number' ? (
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {field.value}
                    </Typography>
                  ) : (
                    field.value
                  )}
                </Box>
              </Stack>
            ))}
          </Stack>
        ) : null}

        {actions ? <Box>{actions}</Box> : null}
      </Stack>
    </Paper>
  )
}
