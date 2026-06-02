'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react'

import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY, isAppLocaleId, type AppLocaleId } from '@/app/i18n/locale'
import { getMessages } from '@/app/i18n/messages'
import type { AppMessages } from '@/app/i18n/messages/types'

export type LocaleController = {
  locale: AppLocaleId
  setLocale: (next: AppLocaleId) => void
  messages: AppMessages
}

const LocaleControllerContext = createContext<LocaleController | null>(null)

export function LocaleControllerProvider({ children }: { children: React.ReactNode }) {
  const subscribe = useCallback((onStoreChange: () => void) => {
    const handler = () => onStoreChange()
    window.addEventListener('storage', handler)
    window.addEventListener('bazaar-locale-change', handler as EventListener)
    return () => {
      window.removeEventListener('storage', handler)
      window.removeEventListener('bazaar-locale-change', handler as EventListener)
    }
  }, [])

  const getSnapshot = useCallback((): AppLocaleId => {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY)
    return isAppLocaleId(raw) ? raw : DEFAULT_LOCALE
  }, [])

  const locale = useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_LOCALE)

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dataset.locale = locale
  }, [locale])

  const setLocale = useCallback((next: AppLocaleId) => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, next)
    window.dispatchEvent(new Event('bazaar-locale-change'))
  }, [])

  const messages = useMemo(() => getMessages(locale), [locale])

  const value = useMemo(() => ({ locale, setLocale, messages }), [locale, setLocale, messages])

  return <LocaleControllerContext.Provider value={value}>{children}</LocaleControllerContext.Provider>
}

export function useLocaleController() {
  const ctx = useContext(LocaleControllerContext)
  if (ctx) return ctx
  return {
    locale: DEFAULT_LOCALE,
    setLocale: () => {},
    messages: getMessages(DEFAULT_LOCALE),
  }
}
