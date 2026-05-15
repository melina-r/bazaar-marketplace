import React, { useEffect } from 'react';
import { useCartStore } from '../features/cart/store/useCartStore';
import { useWishlistStore } from '../features/wishlist/store/useWishlistStore';
import { TabNavigator } from './TabNavigator';

export const AppNavigator = () => {
  const cartCount = useCartStore((s) => s.items.reduce((sum, item) => sum + item.quantity, 0));
  const fetchCart = useCartStore((s) => s.fetchCart);
  const syncWishlist = useWishlistStore((s) => s.syncWishlist);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  useEffect(() => {
    syncWishlist();
  }, [syncWishlist]);

  return <TabNavigator cartBadge={cartCount > 0 ? cartCount : undefined} />;
};
