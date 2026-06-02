'use client'

import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

export type ProductInlineDescriptionProps = {
  description: string
  editing: boolean
  onChange?: (description: string) => void
}

export function ProductInlineDescription({ description, editing, onChange }: ProductInlineDescriptionProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const trimmed = description.trim()

  if (editing) {
    const lineCount = description.split('\n').length
    const rows = Math.min(5, Math.max(2, lineCount))

    return (
      <TextField
        multiline
        fullWidth
        size="small"
        minRows={rows}
        maxRows={5}
        value={description}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder="Descripción en el catálogo…"
        inputProps={{ 'aria-label': 'Descripción del producto' }}
        sx={{
          maxWidth: 640,
          '& .MuiOutlinedInput-root': {
            borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
            bgcolor: alpha(nc.surface_container, 0.4),
            alignItems: 'flex-start',
            fontSize: theme.typography.body2.fontSize,
            lineHeight: 1.5,
            py: 1,
          },
        }}
      />
    )
  }

  if (!trimmed) {
    return (
      <Typography variant="body1" color="text.secondary" sx={{ fontStyle: 'italic', fontWeight: 500 }}>
        Sin descripción
      </Typography>
    )
  }

  return (
    <Typography
      variant="body1"
      color="text.secondary"
      sx={{
        fontWeight: 500,
        lineHeight: 1.55,
        maxWidth: 720,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}
    >
      {description}
    </Typography>
  )
}
