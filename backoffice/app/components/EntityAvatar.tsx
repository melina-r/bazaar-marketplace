'use client'

import Avatar from '@mui/material/Avatar'
import Badge from '@mui/material/Badge'
import { alpha, useTheme } from '@mui/material/styles'

export type EntityAvatarProps = {
  /** Imagen opcional. */
  src?: string
  /** Nombre para calcular iniciales. */
  name: string
  /** Color del indicador (dot). */
  dotColor: string
  /** Tamaño del avatar en px. */
  size?: number
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  const a = parts[0][0] ?? ''
  const b = parts[parts.length - 1][0] ?? ''
  return `${a}${b}`.toUpperCase()
}

export function EntityAvatar({ src, name, dotColor, size = 48 }: EntityAvatarProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <Badge
      overlap="circular"
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      variant="dot"
      sx={{
        '& .MuiBadge-badge': {
          width: 10,
          height: 10,
          borderRadius: '50%',
          border: `2px solid ${nc.surface_container_lowest}`,
          bgcolor: dotColor,
        },
      }}
    >
      <Avatar
        src={src}
        alt=""
        sx={{
          width: size,
          height: size,
          fontFamily: theme.typography.button.fontFamily,
          fontWeight: 800,
          bgcolor: alpha(nc.primary, 0.12),
          color: 'primary.main',
        }}
      >
        {initialsFromName(name)}
      </Avatar>
    </Badge>
  )
}

