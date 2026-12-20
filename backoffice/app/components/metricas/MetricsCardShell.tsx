'use client'

import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

export type MetricsCardShellProps = {
  title: string
  subtitle?: string
  icon?: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
}

export function MetricsCardShell({ title, subtitle, icon, action, children }: MetricsCardShellProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <Card
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx * 1.5}px`,
        border: `1px solid ${alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.22 : 0.55)}`,
        bgcolor: nc.surface_container_lowest,
        backgroundImage: `linear-gradient(180deg, ${alpha(nc.surface_container_lowest, 0.96)}, ${alpha(
          nc.surface_container_low,
          0.55,
        )})`,
        boxShadow:
          theme.palette.mode === 'dark'
            ? `0px 12px 32px ${alpha(nc.inverse_surface, 0.18)}`
            : theme.stitch.editorialShadow,
        overflow: 'hidden',
      }}
    >
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
        <Stack direction="row" spacing={2} alignItems="flex-start" justifyContent="space-between" sx={{ mb: 2 }}>
          <Stack direction="row" spacing={1.25} alignItems="flex-start" sx={{ minWidth: 0 }}>
            {icon ? (
              <Box sx={{ color: nc.primary, pt: 0.15, flexShrink: 0, '& svg': { fontSize: 22 } }}>{icon}</Box>
            ) : null}
            <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 900, letterSpacing: '-0.02em' }}>
              {title}
            </Typography>
            {subtitle ? (
              <Typography variant="body2" sx={{ color: nc.on_surface_variant, mt: 0.25, fontWeight: 600 }}>
                {subtitle}
              </Typography>
            ) : null}
            </Box>
          </Stack>
          {action ? <Box sx={{ flexShrink: 0 }}>{action}</Box> : null}
        </Stack>

        {children}
      </CardContent>
    </Card>
  )
}

