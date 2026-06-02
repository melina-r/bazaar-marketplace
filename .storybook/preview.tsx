import CssBaseline from '@mui/material/CssBaseline'
import { QueryClientProvider } from '@tanstack/react-query'
import { StyledEngineProvider, ThemeProvider } from '@mui/material/styles'
import { initialize, mswLoader } from 'msw-storybook-addon'
import React, { useState } from 'react'

import { makeStorybookQueryClient } from '../app/lib/query/query-provider'
import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY } from '../app/i18n/locale'
import { createAppTheme } from '../app/theme'
import { LocaleControllerProvider } from '../app/locale-context'
import { ThemeControllerProvider, useThemeController } from '../app/theme-context'
import '../app/globals.css'

initialize({
  onUnhandledRequest: 'bypass',
})

const preview = {
  decorators: [
    (Story, context) => {
      const skipThemeController = context.parameters.themeControllerProvider === false
      if (skipThemeController) {
        return (
          <StorybookQueryProvider>
            <StyledEngineProvider injectFirst>
              <LocaleControllerProvider>
                <ThemeProvider theme={createAppTheme('cozy-light')}>
                  <CssBaseline />
                  <Story />
                </ThemeProvider>
              </LocaleControllerProvider>
            </StyledEngineProvider>
          </StorybookQueryProvider>
        )
      }
      return (
        <StorybookQueryProvider>
          <StyledEngineProvider injectFirst>
            <LocaleControllerProvider>
              <ThemeControllerProvider>
                <ThemeBridge>
                  <CssBaseline />
                  <Story />
                </ThemeBridge>
              </ThemeControllerProvider>
            </LocaleControllerProvider>
          </StyledEngineProvider>
        </StorybookQueryProvider>
      )
    },
  ],
  loaders: [
    async () => {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, DEFAULT_LOCALE)
        window.dispatchEvent(new Event('bazaar-locale-change'))
      }
    },
    mswLoader,
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },

    a11y: {
      test: 'todo',
    },
  },
} as const

export default preview

function ThemeBridge({ children }: { children: React.ReactNode }) {
  const { theme: controlledTheme } = useThemeController()
  return <ThemeProvider theme={controlledTheme}>{children}</ThemeProvider>
}

function StorybookQueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => makeStorybookQueryClient())
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
