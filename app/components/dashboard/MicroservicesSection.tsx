'use client'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { MicroserviceStatusCard, type MicroserviceStatusCardProps } from './MicroserviceStatusCard'

export type MicroservicesSectionProps = {
  title?: string
  items: MicroserviceStatusCardProps[]
}

export function MicroservicesSection({ title = 'Microservicios', items }: MicroservicesSectionProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ pb: 0.25 }}>
        <Box
          aria-hidden
          sx={{
            width: 10,
            height: 10,
            borderRadius: 999,
            backgroundImage: `linear-gradient(135deg, ${nc.primary}, ${nc.primary_container})`,
            boxShadow: `0 10px 24px ${alpha(nc.primary, 0.18)}`,
          }}
        />
        <Typography
          variant="h6"
          sx={{
            fontWeight: 900,
            letterSpacing: '-0.02em',
            color: nc.primary,
            position: 'relative',
            '&::after': {
              content: '""',
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: -6,
              height: 3,
              borderRadius: 999,
              backgroundImage: `linear-gradient(90deg, ${alpha(nc.primary, 0.35)}, transparent)`,
            },
          }}
        >
          {title}
        </Typography>
      </Stack>

      <Stack spacing={1.75}>
        {items.map((it) => (
          <MicroserviceStatusCard key={`${it.kind}-${it.name}`} {...it} />
        ))}
      </Stack>
    </Stack>
  )
}
