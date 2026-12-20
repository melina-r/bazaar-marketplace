export const APP_LOCALE_IDS = ['en', 'es'] as const

export type AppLocaleId = (typeof APP_LOCALE_IDS)[number]

export const DEFAULT_LOCALE: AppLocaleId = 'en'

export const LOCALE_STORAGE_KEY = 'bazaar-admin:locale'

export const LOCALE_LABELS: Record<AppLocaleId, string> = {
  en: 'English',
  es: 'Español',
}

/** BCP 47 para `Intl` (fechas, montos). */
export function localeToIntlLocale(locale: AppLocaleId): string {
  return locale === 'es' ? 'es-AR' : 'en-US'
}

export function isAppLocaleId(value: unknown): value is AppLocaleId {
  return typeof value === 'string' && (APP_LOCALE_IDS as readonly string[]).includes(value)
}
