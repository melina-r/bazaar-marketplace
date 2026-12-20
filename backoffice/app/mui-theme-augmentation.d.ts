declare module '@mui/material/styles' {
  interface Theme {
    stitch: {
      namedColors: Record<string, string>
      mainCtaGradient: string
      editorialShadow: string
    }
  }
  interface ThemeOptions {
    stitch?: Partial<Theme['stitch']>
  }
}

export {}
