import type { TranslationKey } from '@/app/i18n/messages/types'
import type { UserMetricsInterval } from '@/app/lib/metrics-user-query'

const INTERVAL_KEYS: Record<UserMetricsInterval, TranslationKey> = {
  daily: 'metrics.interval.daily',
  weekly: 'metrics.interval.weekly',
  monthly: 'metrics.interval.monthly',
  yearly: 'metrics.interval.yearly',
}

export function translateMetricsIntervalLabel(
  interval: UserMetricsInterval,
  t: (key: TranslationKey, params?: Record<string, string | number>) => string,
): string {
  return t(INTERVAL_KEYS[interval])
}
