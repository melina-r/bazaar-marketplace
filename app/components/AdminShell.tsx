'use client'

import Box from '@mui/material/Box'
import type { ReactNode } from 'react'

export type AdminShellProps = {
  /** Rail lateral (p. ej. `<Sidebar … />`). */
  sidebar: ReactNode
  /** Contenido del área principal a la derecha del rail. */
  children: ReactNode
}

/**
 * Layout base del panel: fila [sidebar | main] a altura completa, fondo crema y borde entre columnas.
 * Encaja el patrón que se repite al componer pantallas con `Sidebar` + contenido.
 */
export function AdminShell({ sidebar, children }: AdminShellProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'stretch',
        minHeight: '100vh',
        width: '100%',
        bgcolor: 'background.default',
      }}
    >
      {sidebar}
      <Box
        component="main"
        sx={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          borderLeft: '1px solid',
          borderColor: 'divider',
        }}
      >
        {children}
      </Box>
    </Box>
  )
}
