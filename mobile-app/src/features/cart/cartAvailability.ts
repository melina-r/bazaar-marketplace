import { CartItem } from './types';

export type CartItemAvailabilityIssue = 'out_of_stock' | 'paused' | 'insufficient_stock';

export function getCartItemAvailabilityIssue(item: CartItem): CartItemAvailabilityIssue | null {
  if (item.stock <= 0) return 'out_of_stock';
  if (item.status !== 'active') return 'paused';
  if (item.quantity > item.stock) return 'insufficient_stock';
  return null;
}

export function isCartItemCheckoutBlocked(item: CartItem): boolean {
  return getCartItemAvailabilityIssue(item) !== null;
}

export function hasCheckoutBlockedItems(items: CartItem[]): boolean {
  return items.some(isCartItemCheckoutBlocked);
}

export function getCheckoutBlockedMessage(items: CartItem[]): string | null {
  if (!hasCheckoutBlockedItems(items)) return null;

  const issues = new Set(
    items.map(getCartItemAvailabilityIssue).filter((issue): issue is CartItemAvailabilityIssue => issue !== null),
  );

  if (issues.has('out_of_stock')) return 'Remove out-of-stock items to checkout';
  if (issues.has('insufficient_stock')) return 'Update quantities — not enough stock available';
  if (issues.has('paused')) return 'Remove unavailable items to checkout';
  return 'Some items are unavailable';
}
