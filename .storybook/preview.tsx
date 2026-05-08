import CssBaseline from '@mui/material/CssBaseline'
import { QueryClientProvider } from '@tanstack/react-query'
import { StyledEngineProvider, ThemeProvider } from '@mui/material/styles'
import { initialize, mswLoader } from 'msw-storybook-addon'
import React, { useState } from 'react'

import { makeStorybookQueryClient } from '../app/lib/query/query-provider'
import { createAppTheme } from '../app/theme'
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
              <ThemeProvider theme={createAppTheme('cozy-light')}>
                <CssBaseline />
                <Story />
              </ThemeProvider>
            </StyledEngineProvider>
          </StorybookQueryProvider>
        )
      }
      return (
        <StorybookQueryProvider>
          <StyledEngineProvider injectFirst>
            <ThemeControllerProvider>
              <ThemeBridge>
                <CssBaseline />
                <Story />
              </ThemeBridge>
            </ThemeControllerProvider>
          </StyledEngineProvider>
        </StorybookQueryProvider>
      )
    },
  ],
  loaders: [mswLoader],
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
