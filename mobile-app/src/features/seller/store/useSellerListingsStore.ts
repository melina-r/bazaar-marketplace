import { create } from 'zustand';
import { getSellerListings } from '../../products/services/productService';
import { Listing } from '../../products/types';
import { getApiErrorMessage } from '../../../services/api';

interface SellerListingsStore {
  listings: Listing[];
  isLoading: boolean;
  error: string | null;
  lastFetchedAt: number | null;
  fetchMyListings: (options?: { force?: boolean }) => Promise<void>;
}

const SELLER_LISTINGS_TTL_MS = 30_000;

export const useSellerListingsStore = create<SellerListingsStore>((set, get) => ({
  listings: [],
  isLoading: false,
  error: null,
  lastFetchedAt: null,

  fetchMyListings: async (options) => {
    const now = Date.now();
    if (!options?.force && get().lastFetchedAt !== null && now - get().lastFetchedAt! < SELLER_LISTINGS_TTL_MS) return;

    set({ isLoading: true, error: null });
    try {
      const data = await getSellerListings();
      set({ listings: data, lastFetchedAt: Date.now() });
    } catch (err) {
      set({ error: getApiErrorMessage(err, 'Could not load listings.') });
    } finally {
      set({ isLoading: false });
    }
  },
}));
