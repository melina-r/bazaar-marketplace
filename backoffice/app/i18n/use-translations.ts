'use client'

import { useCallback } from 'react'

import { localeToIntlLocale } from '@/app/i18n/locale'
import type { TranslationKey } from '@/app/i18n/messages/types'
import { translateProductCategory } from '@/app/i18n/product-labels'
import { translate } from '@/app/i18n/translate'
import type { ProductCategoryKey } from '@/app/lib/products/product-category'
import { useLocaleController } from '@/app/locale-context'

export function useTranslations() {
  const { locale, messages, setLocale } = useLocaleController()

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) => translate(messages, key, params),
    [messages],
  )

  const categoryLabel = useCallback(
    (key: ProductCategoryKey) => translateProductCategory(messages, key),
    [messages],
  )

  return {
    t,
    categoryLabel,
    locale,
    setLocale,
    intlLocale: localeToIntlLocale(locale),
  }
}
