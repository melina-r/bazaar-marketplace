import { create } from 'zustand';
import { getSellerListings } from '../../products/services/productService';
import { Listing } from '../../products/types';
import { getApiErrorMessage } from '../../../services/api';

interface SellerListingsStore {
  listings: Listing[];
  isLoading: boolean;
  error: string | null;
  fetchMyListings: () => Promise<void>;
}

export const useSellerListingsStore = create<SellerListingsStore>((set) => ({
  listings: [],
  isLoading: false,
  error: null,

  fetchMyListings: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await getSellerListings();
      set({ listings: data });
    } catch (err) {
      set({ error: getApiErrorMessage(err, 'Could not load listings.') });
    } finally {
      set({ isLoading: false });
    }
  },
}));
