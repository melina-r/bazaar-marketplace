'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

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
  const [themeId, setThemeIdState] = useState<AppThemeId>(() => {
    /* v8 ignore start — SSR: sin `window` en el bundle de servidor */
    if (typeof window === 'undefined') return 'cozy-light'
    /* v8 ignore end */
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return isThemeId(raw) ? raw : 'cozy-light'
  })

  // Sincroniza el atributo para CSS externos/diagnóstico.
  useEffect(() => {
    document.documentElement.dataset.theme = themeId
  }, [themeId])

  const setThemeId = useCallback((next: AppThemeId) => {
    setThemeIdState(next)
    window.localStorage.setItem(STORAGE_KEY, next)
    document.documentElement.dataset.theme = next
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

