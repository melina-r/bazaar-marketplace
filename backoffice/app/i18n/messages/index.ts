import type { AppLocaleId } from '@/app/i18n/locale'
import { enMessages } from '@/app/i18n/messages/en'
import { esMessages } from '@/app/i18n/messages/es'
import type { AppMessages } from '@/app/i18n/messages/types'

const MESSAGES: Record<AppLocaleId, AppMessages> = {
  en: enMessages,
  es: esMessages,
}

export function getMessages(locale: AppLocaleId): AppMessages {
  return MESSAGES[locale]
}

export { enMessages, esMessages }
