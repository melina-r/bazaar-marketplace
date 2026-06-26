import { create } from 'zustand';
import { getSellerReviewRating, listSellerReviews } from '../services/reviewService';
import { SellerReview, SellerReviewRating, SellerReviewsPagination } from '../types';

const PAGE_SIZE = 20;

interface SellerReviewsStore {
  sellerId: string | null;
  summary: SellerReviewRating | null;
  reviews: SellerReview[];
  pagination: SellerReviewsPagination | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
  fetchReviews: (sellerId: string) => Promise<void>;
  loadMore: () => Promise<void>;
}

export const useSellerReviewsStore = create<SellerReviewsStore>((set, get) => ({
  sellerId: null,
  summary: null,
  reviews: [],
  pagination: null,
  isLoading: false,
  isLoadingMore: false,
  error: null,

  fetchReviews: async (sellerId: string) => {
    set({ sellerId, isLoading: true, error: null, reviews: [], pagination: null, summary: null });
    try {
      const [summaryResponse, listResponse] = await Promise.all([
        getSellerReviewRating(sellerId),
        listSellerReviews(sellerId, 1, PAGE_SIZE),
      ]);
      set({
        summary: summaryResponse,
        reviews: listResponse.data,
        pagination: listResponse.pagination,
      });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to load reviews' });
    } finally {
      set({ isLoading: false });
    }
  },

  loadMore: async () => {
    const { pagination, isLoading, isLoadingMore, sellerId } = get();
    if (isLoading || isLoadingMore) return;
    if (!pagination || !pagination.hasMore || !sellerId) return;

    set({ isLoadingMore: true });
    try {
      const response = await listSellerReviews(sellerId, pagination.page + 1, PAGE_SIZE);
      set((state) => ({
        reviews: [...state.reviews, ...response.data],
        pagination: response.pagination,
      }));
    } catch {
      // ignore pagination errors
    } finally {
      set({ isLoadingMore: false });
    }
  },
}));
