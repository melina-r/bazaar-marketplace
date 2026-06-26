import { describe, expect, it } from 'vitest'

import {
  isProductSellerIdPresent,
  resolveSellerProfileModerationTarget,
  type SellerProfileSummary,
} from '@/app/lib/products/product-seller-profiles'

const profile: SellerProfileSummary = {
  displayName: 'Melina',
  profileId: 61,
  userId: 'xtIWlyUvzlRxK2kpeuFeKHm0DBH3',
  adminStatus: 'allowed',
}

describe('isProductSellerIdPresent', () => {
  it('rechaza vacío y placeholder', () => {
    expect(isProductSellerIdPresent(undefined)).toBe(false)
    expect(isProductSellerIdPresent('')).toBe(false)
    expect(isProductSellerIdPresent('—')).toBe(false)
  })

  it('acepta ids reales', () => {
    expect(isProductSellerIdPresent('61')).toBe(true)
    expect(isProductSellerIdPresent('firebase-uid')).toBe(true)
  })
})

describe('resolveSellerProfileModerationTarget', () => {
  it('devuelve profileId y userId para el mismo endpoint que usuarios', () => {
    expect(resolveSellerProfileModerationTarget(profile)).toEqual({
      userProfileId: 61,
      userId: 'xtIWlyUvzlRxK2kpeuFeKHm0DBH3',
    })
  })

  it('devuelve null si falta userId', () => {
    expect(resolveSellerProfileModerationTarget({ ...profile, userId: undefined })).toBeNull()
    expect(resolveSellerProfileModerationTarget(null)).toBeNull()
  })
})
