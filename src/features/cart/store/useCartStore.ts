import { create } from 'zustand';
import * as cartService from '../services/cartService';
import { AddToCartParams, CartItem } from '../types';
import { notifyError, notifySuccess } from '../../../services/notify';

interface CartStore {
  items: CartItem[];
  total: number;
  isLoading: boolean;
  error: string | null;
  lastFetchedAt: number | null;
  fetchCart: (options?: { force?: boolean }) => Promise<void>;
  addItem: (params: AddToCartParams, options?: { silent?: boolean }) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CART_WRITE_OVERRIDES: Record<number, string> = {
  400: 'Invalid quantity.',
  404: 'This product is no longer available.',
  409: 'Not enough stock available.',
  503: 'Service unavailable. Please try again in a moment.',
};

const CART_TTL_MS = 30_000;

export const useCartStore = create<CartStore>((set) => ({
  items: [],
  total: 0,
  isLoading: false,
  error: null,
  lastFetchedAt: null,

  fetchCart: async (options) => {
    const now = Date.now();
    const lastFetchedAt = useCartStore.getState().lastFetchedAt;
    if (!options?.force && lastFetchedAt !== null && now - lastFetchedAt < CART_TTL_MS) return;

    set({ isLoading: true, error: null });
    try {
      const { data = [], total = 0 } = await cartService.getCart();
      set({ items: data, total, lastFetchedAt: Date.now() });
    } catch (err) {
      set({
        error: notifyError(err, {
          title: 'Could not load cart',
          fallback: 'Please try again in a moment.',
        }),
      });
    } finally {
      set({ isLoading: false });
    }
  },

  addItem: async (params, options) => {
    set({ error: null });
    try {
      const { data = [], total = 0 } = await cartService.addItem(params);
      set({ items: data, total, lastFetchedAt: Date.now() });
      if (!options?.silent) {
        notifySuccess('Added to cart');
      }
    } catch (err) {
      set({
        error: notifyError(err, {
          title: 'Could not add to cart',
          fallback: 'Please try again in a moment.',
          overrides: CART_WRITE_OVERRIDES,
        }),
      });
    }
  },

  updateQuantity: async (productId, quantity) => {
    set({ error: null });
    try {
      const { data = [], total = 0 } = await cartService.updateItem(productId, { quantity });
      set({ items: data, total, lastFetchedAt: Date.now() });
    } catch (err) {
      set({
        error: notifyError(err, {
          title: 'Could not update quantity',
          fallback: 'Please try again in a moment.',
          overrides: CART_WRITE_OVERRIDES,
        }),
      });
    }
  },

  removeItem: async (productId) => {
    set({ error: null });
    try {
      const { data = [], total = 0 } = await cartService.removeItem(productId);
      set({ items: data, total, lastFetchedAt: Date.now() });
    } catch (err) {
      set({
        error: notifyError(err, {
          title: 'Could not remove item',
          fallback: 'Please try again in a moment.',
        }),
      });
    }
  },

  clearCart: async () => {
    set({ error: null });
    try {
      const { data = [], total = 0 } = await cartService.clearCart();
      set({ items: data, total, lastFetchedAt: Date.now() });
    } catch (err) {
      set({
        error: notifyError(err, {
          title: 'Could not clear cart',
          fallback: 'Please try again in a moment.',
        }),
      });
    }
  },
}));
