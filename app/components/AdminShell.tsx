'use client'

import Box from '@mui/material/Box'
import type { ReactNode } from 'react'

export type AdminShellProps = {
  /** Rail lateral (p. ej. `<Sidebar … />`). */
  sidebar: ReactNode
  /** Contenido del área principal a la derecha del rail. */
  children: ReactNode
  /** Slot extra fuera del flujo (p. ej. `<Drawer>` para el sidebar en mobile). */
  overlay?: ReactNode
}

/**
 * Layout base del panel: fila [sidebar | main] a altura completa, fondo crema y borde entre columnas.
 * En mobile el rail se oculta (se muestra vía `overlay`/Drawer) y el área principal ocupa todo el ancho.
 */
export function AdminShell({ sidebar, children, overlay }: AdminShellProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'stretch',
        height: '100vh',
        width: '100%',
        bgcolor: 'background.default',
        overflow: 'hidden',
      }}
    >
      <Box sx={{ display: { xs: 'none', md: 'flex' }, flexShrink: 0 }}>{sidebar}</Box>
      <Box
        component="main"
        sx={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          borderLeft: { xs: 'none', md: '1px solid' },
          borderColor: 'divider',
          height: '100vh',
          overflow: 'hidden',
        }}
      >
        {children}
      </Box>
      {overlay}
    </Box>
  )
}
