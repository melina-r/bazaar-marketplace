import CssBaseline from '@mui/material/CssBaseline'
import { StyledEngineProvider, ThemeProvider } from '@mui/material/styles'
import { initialize, mswLoader } from 'msw-storybook-addon'
import React from 'react'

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
          <StyledEngineProvider injectFirst>
            <ThemeProvider theme={createAppTheme('cozy-light')}>
              <CssBaseline />
              <Story />
            </ThemeProvider>
          </StyledEngineProvider>
        )
      }
      return (
        <StyledEngineProvider injectFirst>
          <ThemeControllerProvider>
            <ThemeBridge>
              <CssBaseline />
              <Story />
            </ThemeBridge>
          </ThemeControllerProvider>
        </StyledEngineProvider>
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
