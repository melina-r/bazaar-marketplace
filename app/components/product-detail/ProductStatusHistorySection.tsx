'use client'

import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'

import HistoryRounded from '@mui/icons-material/HistoryRounded'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bffFetch } from '@/app/lib/api/fetch'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'
import {
  productDetailSectionSx,
  productDetailSectionTitleSx,
  productDetailSubsectionLabelSx,
} from '@/app/components/product-detail/product-detail-section'
import { bffAdminProductStatusHistoryPath } from '@/app/lib/query/bff-paths'
import { adminQueryKeys } from '@/app/lib/query/query-keys'

const statusHistoryRecordSchema = z.object({
  changedBy: z.string(),
  fieldName: z.string().min(1),
  oldStatus: z.string(),
  newStatus: z.string().min(1),
  changedAt: z.string(),
})

const statusHistoryResponseSchema = z.object({
  data: z.array(statusHistoryRecordSchema),
})

type StatusHistoryRecord = z.infer<typeof statusHistoryRecordSchema>

function formatDate(iso: string, locale: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

type StatusTone = 'success' | 'warning' | 'error' | 'neutral'

/** Color semántico según el valor del estado (alineado con `ProductCatalogStatusCard`). */
function toneForStatus(status: string): StatusTone {
  switch (status.trim().toLowerCase()) {
    case 'active':
    case 'allowed':
    case 'available':
    case 'approved':
      return 'success'
    case 'paused':
    case 'pending':
      return 'warning'
    case 'blocked':
    case 'cancelled':
    case 'canceled':
    case 'deleted':
    case 'removed':
    case 'rejected':
      return 'error'
    default:
      return 'neutral'
  }
}

type StatusChipProps = { label: string }

function StatusChip({ label }: StatusChipProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const empty = !label || label === 'null' || label === 'undefined'
  const tone: StatusTone = empty ? 'neutral' : toneForStatus(label)

  let chipColors = {
    bgcolor: alpha(nc.surface_container_high, 0.85),
    color: nc.on_surface_variant,
    border: `1px solid ${alpha(nc.outline_variant, 0.45)}`,
  }

  if (tone === 'success') {
    chipColors = {
      bgcolor: alpha(theme.palette.success.main, 0.1),
      color: theme.palette.success.dark,
      border: `1px solid ${alpha(theme.palette.success.main, 0.28)}`,
    }
  } else if (tone === 'warning') {
    chipColors = {
      bgcolor: alpha(nc.secondary_container, 0.55),
      color: nc.on_secondary_container,
      border: `1px solid ${alpha(nc.secondary, 0.22)}`,
    }
  } else if (tone === 'error') {
    chipColors = {
      bgcolor: alpha(theme.palette.error.main, 0.1),
      color: theme.palette.error.main,
      border: `1px solid ${alpha(theme.palette.error.main, 0.3)}`,
    }
  }

  return (
    <Chip
      label={empty ? '—' : label}
      size="small"
      sx={{
        fontWeight: 800,
        fontSize: 11,
        letterSpacing: '0.04em',
        height: 24,
        borderRadius: 999,
        ...chipColors,
      }}
    />
  )
}

type StatusHistoryRowProps = {
  record: StatusHistoryRecord
  isLast: boolean
}

function StatusHistoryRow({ record, isLast }: StatusHistoryRowProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t, intlLocale } = useTranslations()

  return (
    <Stack direction="row" spacing={0} sx={{ position: 'relative' }}>
      {/* Línea de tiempo vertical */}
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mr: 2, flexShrink: 0 }}>
        <Box
          aria-hidden
          sx={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            bgcolor: nc.primary,
            border: `2px solid ${alpha(nc.primary, 0.35)}`,
            mt: 0.5,
            flexShrink: 0,
          }}
        />
        {!isLast && (
          <Box
            aria-hidden
            sx={{
              width: 2,
              flex: 1,
              minHeight: 28,
              bgcolor: alpha(nc.outline_variant, 0.55),
              mt: 0.5,
            }}
          />
        )}
      </Box>

      {/* Contenido del evento */}
      <Stack spacing={0.5} sx={{ pb: isLast ? 0 : 2.5, flex: 1, minWidth: 0 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ xs: 'flex-start', sm: 'center' }} flexWrap="wrap">
          <Typography
            component="span"
            sx={{ ...productDetailSubsectionLabelSx(theme) }}
          >
            {record.fieldName}
          </Typography>

          <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
            <StatusChip label={record.oldStatus} />
            <Typography
              component="span"
              variant="caption"
              sx={{ fontWeight: 800, color: nc.on_surface_variant }}
              aria-hidden
            >
              {t('products.statusHistory.arrowSeparator')}
            </Typography>
            <StatusChip label={record.newStatus} />
          </Stack>
        </Stack>

        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
          <Typography variant="caption" color="text.secondary">
            {formatDate(record.changedAt, intlLocale)}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              color: nc.on_surface_variant,
              fontFamily: 'monospace',
              fontSize: 11,
            }}
          >
            {record.changedBy?.trim() ? record.changedBy : t('products.statusHistory.noActor')}
          </Typography>
        </Stack>
      </Stack>
    </Stack>
  )
}

function StatusHistorySkeleton() {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <Stack spacing={2.5}>
      {[1, 2, 3].map((i) => (
        <Stack key={i} direction="row" spacing={2} alignItems="flex-start">
          <Skeleton variant="circular" width={10} height={10} sx={{ mt: 0.5, flexShrink: 0, bgcolor: alpha(nc.outline_variant, 0.55) }} />
          <Stack spacing={0.75} flex={1}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Skeleton variant="rounded" width={80} height={16} sx={{ borderRadius: 999 }} />
              <Skeleton variant="rounded" width={60} height={22} sx={{ borderRadius: 999 }} />
              <Skeleton variant="text" width={14} height={16} />
              <Skeleton variant="rounded" width={72} height={22} sx={{ borderRadius: 999 }} />
            </Stack>
            <Stack direction="row" spacing={1.5}>
              <Skeleton variant="text" width={120} height={14} />
              <Skeleton variant="text" width={100} height={14} />
            </Stack>
          </Stack>
        </Stack>
      ))}
    </Stack>
  )
}

export type ProductStatusHistorySectionProps = {
  productId: string
}

export function ProductStatusHistorySection({ productId }: ProductStatusHistorySectionProps) {
  const theme = useTheme()
  const { t } = useTranslations()

  const { data, isPending, isError } = useQuery({
    queryKey: adminQueryKeys.productStatusHistory(productId),
    queryFn: async () => {
      const res = await bffFetch(bffAdminProductStatusHistoryPath(productId), { cache: 'no-store' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json: unknown = await res.json()
      const parsed = statusHistoryResponseSchema.safeParse(json)
      return parsed.success ? parsed.data.data : []
    },
    retry: false,
  })

  const records: StatusHistoryRecord[] = data ?? []

  return (
    <Box
      component="section"
      aria-label={t('products.statusHistory.title')}
      sx={productDetailSectionSx(theme)}
    >
      <Stack spacing={2.5}>
        <Stack direction="row" spacing={1.25} alignItems="center">
          <HistoryRounded sx={{ fontSize: 20, color: theme.palette.primary.main }} aria-hidden />
          <Stack spacing={0.25}>
            <Typography variant="h6" sx={productDetailSectionTitleSx(theme)}>
              {t('products.statusHistory.title')}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t('products.statusHistory.subtitle')}
            </Typography>
          </Stack>
        </Stack>

        {isError ? (
          <Alert
            severity="warning"
            variant="outlined"
            sx={{ borderRadius: `${bazaarStitchCardBorderRadiusPx}px` }}
          >
            {t('products.statusHistory.loadError')}
          </Alert>
        ) : isPending ? (
          <StatusHistorySkeleton />
        ) : records.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            {t('products.statusHistory.empty')}
          </Typography>
        ) : (
          <Stack>
            {records.map((record, i) => (
              <StatusHistoryRow
                key={`${record.changedAt}-${record.fieldName}-${i}`}
                record={record}
                isLast={i === records.length - 1}
              />
            ))}
          </Stack>
        )}
      </Stack>
    </Box>
  )
}
