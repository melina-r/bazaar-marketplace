'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react'

import type { Theme } from '@mui/material/styles'

import type { AppThemeId } from '@/app/theme'
import { APP_THEME_IDS, createAppTheme } from '@/app/theme'

const STORAGE_KEY = 'bazaar-admin:theme'

export type ThemeController = {
  themeId: AppThemeId
  setThemeId: (next: AppThemeId) => void
  theme: Theme
}

const ThemeControllerContext = createContext<ThemeController | null>(null)

function isThemeId(value: unknown): value is AppThemeId {
  return typeof value === 'string' && (APP_THEME_IDS as readonly string[]).includes(value)
}

export function ThemeControllerProvider({ children }: { children: React.ReactNode }) {
  const subscribe = useCallback((onStoreChange: () => void) => {
    const handler = () => onStoreChange()
    window.addEventListener('storage', handler)
    window.addEventListener('bazaar-theme-change', handler as EventListener)
    return () => {
      window.removeEventListener('storage', handler)
      window.removeEventListener('bazaar-theme-change', handler as EventListener)
    }
  }, [])

  const getSnapshot = useCallback((): AppThemeId => {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return isThemeId(raw) ? raw : ('cozy-light' as AppThemeId)
  }, [])

  // SSR + primer render deben ser determinísticos para evitar hydration mismatch.
  const themeId = useSyncExternalStore(subscribe, getSnapshot, () => 'cozy-light' as AppThemeId)

  // Sincroniza el atributo para CSS externos/diagnóstico.
  useEffect(() => {
    document.documentElement.dataset.theme = themeId
  }, [themeId])

  const setThemeId = useCallback((next: AppThemeId) => {
    window.localStorage.setItem(STORAGE_KEY, next)
    window.dispatchEvent(new Event('bazaar-theme-change'))
  }, [])

  const theme = useMemo(() => createAppTheme(themeId), [themeId])

  const value = useMemo(() => ({ themeId, setThemeId, theme }), [theme, themeId, setThemeId])

  return <ThemeControllerContext.Provider value={value}>{children}</ThemeControllerContext.Provider>
}

export function useThemeController() {
  const ctx = useContext(ThemeControllerContext)
  if (ctx) return ctx
  // Fallback seguro (evita crashear en entornos donde el provider aún no está montado,
  // p. ej. tests/stories aisladas). En la app real siempre se provee desde `MuiProviders`.
  return {
    themeId: 'cozy-light',
    setThemeId: () => {},
    theme: createAppTheme('cozy-light'),
  }
}

