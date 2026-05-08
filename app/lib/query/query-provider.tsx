'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

function makeAppQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
      },
    },
  })
}

/** QueryClient para Storybook / tests: sin reintentos para plays deterministas. */
export function makeStorybookQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 0,
        refetchOnWindowFocus: false,
      },
    },
  })
}

export function AppQueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(makeAppQueryClient)
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
