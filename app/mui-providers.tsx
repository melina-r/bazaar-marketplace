"use client";

import { AppRouterCacheProvider } from "@mui/material-nextjs/v13-appRouter";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import type { ReactNode } from "react";

import { ThemeControllerProvider, useThemeController } from "./theme-context";
import { LocaleControllerProvider } from "./locale-context";

export default function MuiProviders({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <AppRouterCacheProvider options={{ enableCssLayer: false }}>
      <LocaleControllerProvider>
        <ThemeControllerProvider>
          <MuiThemeBridge>{children}</MuiThemeBridge>
        </ThemeControllerProvider>
      </LocaleControllerProvider>
    </AppRouterCacheProvider>
  );
}

function MuiThemeBridge({ children }: { children: ReactNode }) {
  const { theme } = useThemeController();
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}
