import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import {
  applySellerProfilesToProductRows,
  buildSellerProfileMap,
  isProductSellerIdPresent,
  resolveSellerProfileModerationTarget,
  sellerProfileSummaryFromRow,
  type SellerProfileSummary,
} from '@/app/lib/products/product-seller-profiles'
import type { AdminUserProfileRow } from '@/app/lib/user-profiles-gateway-response'

function ProductSellerProfilesStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const sampleProfile: AdminUserProfileRow = {
  id: 61,
  userId: 'firebase-uid-61',
  username: 'melina6',
  email: 'melina@bazaar.test',
  firstName: 'Melina',
  lastName: 'Kwkwk',
  imageUri: 'https://example.com/avatar.png',
  dni: '12345678',
  location: 'Buenos Aires, AR',
  createdAt: '2026-06-17T00:00:00.000Z',
  updatedAt: '2026-06-18T00:00:00.000Z',
  adminStatus: 'allowed',
}

const meta = {
  title: 'Bazaar/Lib/ProductSellerProfiles',
  component: ProductSellerProfilesStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof ProductSellerProfilesStoryShell>

export default meta
type Story = StoryObj<typeof meta>

export const ModeracionVendedor: Story = {
  play: async () => {
    await expect(isProductSellerIdPresent(undefined)).toBe(false)
    await expect(isProductSellerIdPresent('')).toBe(false)
    await expect(isProductSellerIdPresent('—')).toBe(false)
    await expect(isProductSellerIdPresent('61')).toBe(true)

    const summary = sellerProfileSummaryFromRow(sampleProfile)
    await expect(resolveSellerProfileModerationTarget(summary)).toEqual({
      userProfileId: 61,
      userId: 'firebase-uid-61',
    })
    await expect(resolveSellerProfileModerationTarget(null)).toBeNull()
    await expect(resolveSellerProfileModerationTarget({ ...summary, userId: undefined })).toBeNull()
  },
}

export const ResumenPerfil: Story = {
  play: async () => {
    const full = sellerProfileSummaryFromRow(sampleProfile)
    await expect(full.displayName).toBe('Melina Kwkwk')
    await expect(full.userId).toBe('firebase-uid-61')

    const sparse: AdminUserProfileRow = {
      ...sampleProfile,
      firstName: '',
      lastName: '',
      userId: '',
      email: '',
      dni: '—',
      location: '—',
      createdAt: '',
    }
    const sparseSummary = sellerProfileSummaryFromRow(sparse)
    await expect(sparseSummary.displayName).toBe('melina6')
    await expect(sparseSummary.userId).toBeUndefined()
    await expect(sparseSummary.location).toBeUndefined()
    await expect(sparseSummary.dni).toBeUndefined()
    await expect(sparseSummary.memberSince).toBeUndefined()
  },
}

export const MapaYFilas: Story = {
  play: async () => {
    const map = buildSellerProfileMap([sampleProfile])
    await expect(map.get('61')?.displayName).toBe('Melina Kwkwk')

    const rows = applySellerProfilesToProductRows(
      [
        { id: '1', name: 'Producto A', sellerId: '61', sellerName: '', priceCents: 1000, status: 'active' },
        { id: '2', name: 'Producto B', sellerId: '999', sellerName: '', priceCents: 2000, status: 'active' },
        { id: '3', name: 'Producto C', sellerId: '', sellerName: '', priceCents: 3000, status: 'active' },
      ],
      map,
    )
    await expect(rows[0]?.sellerName).toBe('Melina Kwkwk')
    await expect(rows[1]?.sellerName).toBe('')
    await expect(rows[2]?.sellerName).toBe('')

    const direct: SellerProfileSummary = {
      displayName: 'Direct',
      profileId: 99,
      userId: 'uid-99',
      adminStatus: 'blocked',
    }
    await expect(resolveSellerProfileModerationTarget(direct)?.userId).toBe('uid-99')
  },
}
