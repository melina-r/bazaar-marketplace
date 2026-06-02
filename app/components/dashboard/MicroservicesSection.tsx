'use client'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { useTranslations } from '@/app/i18n/use-translations'

import {
  MicroserviceStatusCard,
  MicroserviceStatusCardSkeleton,
  type MicroserviceStatusCardProps,
} from './MicroserviceStatusCard'

export type MicroservicesSectionItem =
  | MicroserviceStatusCardProps
  | { loading: true; kind: MicroserviceStatusCardProps['kind']; name: string }

export type MicroservicesSectionProps = {
  title?: string
  items: MicroservicesSectionItem[]
}

function isSectionItemLoading(it: MicroservicesSectionItem): it is Extract<MicroservicesSectionItem, { loading: true }> {
  return 'loading' in it && it.loading === true
}

export function MicroservicesSection({ title, items }: MicroservicesSectionProps) {
  const theme = useTheme()
  const { t } = useTranslations()
  const nc = theme.stitch.namedColors
  const resolvedTitle = title ?? t('dashboard.microservices.title')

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
          {resolvedTitle}
        </Typography>
      </Stack>

      <Stack spacing={1.75}>
        {items.map((it) =>
          isSectionItemLoading(it) ? (
            <MicroserviceStatusCardSkeleton key={`${it.kind}-${it.name}-loading`} serviceLabel={it.name} />
          ) : (
            <MicroserviceStatusCard key={`${it.kind}-${it.name}`} {...it} />
          ),
        )}
      </Stack>
    </Stack>
  )
}
