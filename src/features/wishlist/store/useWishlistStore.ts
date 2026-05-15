import { create } from 'zustand';
import * as wishlistService from '../services/wishlistService';
import { WishlistEntry, WishlistItem } from '../types';
import { notifyError, notifySuccess } from '../../../services/notify';

interface WishlistStore {
  items: WishlistEntry[];
  itemsView: WishlistItem[];
  productIds: string[];
  total: number;
  isLoading: boolean;
  error: string | null;
  syncWishlist: () => Promise<void>;
  fetchWishlist: () => Promise<void>;
  addItem: (productId: string) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  isInWishlist: (productId: string) => boolean;
}

const WISHLIST_WRITE_OVERRIDES: Record<number, string> = {
  400: 'Invalid product.',
  404: 'This product is no longer available.',
  409: 'This product is already in your wishlist.',
  503: 'Service unavailable. Please try again in a moment.',
};

export const useWishlistStore = create<WishlistStore>((set, get) => ({
  items: [],
  itemsView: [],
  productIds: [],
  total: 0,
  isLoading: false,
  error: null,

  syncWishlist: async () => {
    try {
      const { data = [], total } = await wishlistService.getWishlist();
      console.log('Wishlist synced:', data);
      set({
        productIds: data.map((item) => item.productId),
        total: total ?? data.length,
      });
    } catch (err) {
      set({
        error: notifyError(err, {
          title: 'Could not load wishlist',
          fallback: 'Please try again in a moment.',
        }),
      });
    }
  },

  fetchWishlist: async () => {
    set({ isLoading: true, error: null });
    try {
      const [wishlistEntries, wishlistView] = await Promise.all([
        wishlistService.getWishlist(),
        wishlistService.getWishlistItems(),
      ]);

      const entryItems = wishlistEntries.data ?? [];
      const viewItems = wishlistView.data ?? [];
      set({
        items: entryItems,
        itemsView: viewItems,
        productIds: entryItems.map((item) => item.productId),
        total: wishlistView.total ?? viewItems.length,
      });
    } catch (err) {
      set({
        error: notifyError(err, {
          title: 'Could not load wishlist',
          fallback: 'Please try again in a moment.',
        }),
      });
    } finally {
      set({ isLoading: false });
    }
  },

  addItem: async (productId) => {
    set({ error: null });
    try {
      await wishlistService.addItem(productId);
      await get().syncWishlist();
      notifySuccess('Added to wishlist');
    } catch (err) {
      set({
        error: notifyError(err, {
          title: 'Could not update wishlist',
          fallback: 'Please try again in a moment.',
          overrides: WISHLIST_WRITE_OVERRIDES,
        }),
      });
    }
  },

  removeItem: async (productId) => {
    set({ error: null });
    try {
      await wishlistService.removeItem(productId);
      set((state) => ({
        items: state.items.filter((item) => item.productId !== productId),
        itemsView: state.itemsView.filter((item) => item.productId !== productId),
      }));
      await get().syncWishlist();
      notifySuccess('Removed from wishlist');
    } catch (err) {
      set({
        error: notifyError(err, {
          title: 'Could not update wishlist',
          fallback: 'Please try again in a moment.',
          overrides: WISHLIST_WRITE_OVERRIDES,
        }),
      });
    }
  },

  isInWishlist: (productId) => get().productIds.includes(productId),
}));
