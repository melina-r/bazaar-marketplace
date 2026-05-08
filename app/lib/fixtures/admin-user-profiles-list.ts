import type { components } from '@/app/lib/gateway/openapi-types'

export const adminUserProfilesListFixture: components['schemas']['MultipleUserProfilesResponseDto'] = {
  data: [
    {
      id: 101,
      username: 'laura.mitre',
      firstName: 'Laura',
      lastName: 'Mitre',
      imageUri: 'https://picsum.photos/seed/laura/128/128',
      dni: '30123456',
      location: 'CABA, AR',
      createdAt: '2023-10-12T12:00:00.000Z',
      updatedAt: '2025-01-03T09:20:00.000Z',
    },
    {
      id: 102,
      username: 'marcos.diaz',
      firstName: 'Marcos',
      lastName: 'Díaz',
      imageUri: 'https://picsum.photos/seed/marcos/128/128',
      dni: '28999888',
      location: 'Córdoba, AR',
      createdAt: '2023-09-01T08:30:00.000Z',
      updatedAt: '2025-02-10T18:42:00.000Z',
    },
    {
      id: 103,
      username: 'sofia.ocampo',
      firstName: 'Sofía',
      lastName: 'Ocampo',
      imageUri: 'https://picsum.photos/seed/sofia/128/128',
      dni: '33444555',
      location: 'Rosario, AR',
      createdAt: '2024-01-15T10:05:00.000Z',
      updatedAt: '2025-03-22T11:11:00.000Z',
    },
    {
      id: 104,
      username: 'leo.gomez',
      firstName: 'Leo',
      lastName: 'Gómez',
      imageUri: 'https://picsum.photos/seed/leo/128/128',
      dni: '25777111',
      location: 'Mendoza, AR',
      createdAt: '2023-05-20T16:10:00.000Z',
      updatedAt: '2025-04-08T07:55:00.000Z',
    },
  ],
  count: 128,
}

