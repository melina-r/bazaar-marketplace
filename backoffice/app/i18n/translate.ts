import type { AppMessages } from '@/app/i18n/messages/types'
import type { TranslationKey } from '@/app/i18n/messages/types'

export function translate(
  messages: AppMessages,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  const parts = key.split('.')
  let cur: unknown = messages

  for (const part of parts) {
    if (cur == null || typeof cur !== 'object' || !(part in cur)) {
      return key
    }
    cur = (cur as Record<string, unknown>)[part]
  }

  let result = typeof cur === 'string' ? cur : key

  if (params) {
    for (const [paramKey, value] of Object.entries(params)) {
      result = result.replaceAll(`{${paramKey}}`, String(value))
    }
  }

  return result
}
