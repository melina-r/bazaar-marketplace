import type { components } from '@/app/lib/gateway/openapi-types'

/** Fixture de dev para `GET /api/user-profiles/me` (envelope `SingleUserProfileResponseDto`). */
export const myProfileFixture: components['schemas']['SingleUserProfileResponseDto'] = {
  data: {
    id: 1,
    userId: 'fixture-uid-me',
    username: 'curador.jefe',
    email: 'curador.jefe@bazaar.test',
    firstName: 'Curador',
    lastName: 'Jefe',
    imageUri: 'https://picsum.photos/seed/curador-jefe/256/256',
    dni: '30111222',
    location: 'CABA, AR',
    createdAt: '2023-04-01T10:00:00.000Z',
    updatedAt: '2025-05-20T18:30:00.000Z',
    isBlocked: false,
  },
}
