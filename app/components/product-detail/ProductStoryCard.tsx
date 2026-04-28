'use client'

import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

export type ProductStoryCardProps = {
  curatedDescription: string
  editable?: boolean
  onChange?: (next: { curatedDescription: string }) => void
}

export function ProductStoryCard({ curatedDescription, editable = true, onChange }: ProductStoryCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <Stack
      spacing={1.5}
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
        border: `1px solid ${alpha(nc.outline_variant, 0.75)}`,
        bgcolor: nc.surface_container_lowest,
        boxShadow: theme.stitch.editorialShadow,
        p: 2.5,
      }}
    >
      <Typography component="h2" variant="h6" sx={{ fontWeight: 900, color: 'text.primary' }}>
        Historia del producto
      </Typography>

      <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>
        Descripción curada
      </Typography>

      <TextField
        multiline
        minRows={6}
        value={curatedDescription}
        disabled={!editable}
        onChange={(e) => {
          onChange?.({ curatedDescription: e.target.value })
        }}
        placeholder="Escribí una descripción clara y orientada a la conversión…"
        inputProps={{ 'aria-label': 'Descripción curada' }}
        sx={{
          '& .MuiOutlinedInput-root': {
            borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
            bgcolor: alpha(nc.surface_container, 0.25),
            alignItems: 'flex-start',
          },
        }}
      />
    </Stack>
  )
}

