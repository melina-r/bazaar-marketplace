'use client'

import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import type { ReactNode } from 'react'

import { Login } from '@/app/components/Login'

import { useAuth } from './auth-context'

export type RequireAdminProps = {
  children: ReactNode
}

/**
 * Compuerta de acceso al panel: monta `children` cuando hay sesión Firebase activa
 * y muestra el formulario de login en otro caso.
 */
export function RequireAdmin({ children }: RequireAdminProps) {
  const { state, signInError, signIn } = useAuth()

  if (state.status === 'loading') {
    return (
      <Box
        role="status"
        aria-label="Cargando sesión"
        sx={{
          minHeight: '100vh',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default',
        }}
      >
        <CircularProgress />
      </Box>
    )
  }

  if (state.status === 'signed-out') {
    return (
      <Login
        errorMessage={signInError}
        onSubmit={({ email, password }) => signIn(email, password)}
      />
    )
  }

  return <>{children}</>
}
