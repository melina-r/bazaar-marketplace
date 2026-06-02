import { describe, expect, it } from 'vitest'

import { findSellerProfileRow } from '@/app/lib/products/resolve-seller-profile'
import type { AdminUserProfileRow } from '@/app/lib/user-profiles-gateway-response'

const rows: AdminUserProfileRow[] = [
  {
    id: 51,
    userId: 'firebase-uid-53',
    username: 'carmen',
    firstName: 'Carmelita',
    lastName: 'Montachelo',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    adminStatus: 'allowed',
    dni: '—',
    location: '',
  },
]

describe('findSellerProfileRow', () => {
  it('prioriza match por userId (sellerId del producto)', () => {
    expect(findSellerProfileRow(rows, 'firebase-uid-53')?.firstName).toBe('Carmelita')
  })

  it('resuelve por id numérico de perfil', () => {
    expect(findSellerProfileRow(rows, '51')?.firstName).toBe('Carmelita')
  })

  it('devuelve undefined si no hay coincidencia', () => {
    expect(findSellerProfileRow(rows, '999')).toBeUndefined()
  })
})
