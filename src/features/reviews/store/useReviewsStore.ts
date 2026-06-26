import { create } from 'zustand';
import { getProductReviewRating, listProductReviews } from '../services/reviewService';
import { ProductReview, ProductReviewRating, ProductReviewsPagination } from '../types';

const PAGE_SIZE = 20;

interface ReviewsStore {
  productId: string | null;
  summary: ProductReviewRating | null;
  reviews: ProductReview[];
  pagination: ProductReviewsPagination | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
  fetchReviews: (productId: string) => Promise<void>;
  loadMore: () => Promise<void>;
}

export const useReviewsStore = create<ReviewsStore>((set, get) => ({
  productId: null,
  summary: null,
  reviews: [],
  pagination: null,
  isLoading: false,
  isLoadingMore: false,
  error: null,

  fetchReviews: async (productId: string) => {
    set({ productId, isLoading: true, error: null, reviews: [], pagination: null, summary: null });
    try {
      const [summaryResponse, listResponse] = await Promise.all([
        getProductReviewRating(productId),
        listProductReviews(productId, 1, PAGE_SIZE),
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
    const { pagination, isLoading, isLoadingMore, productId } = get();
    if (isLoading || isLoadingMore) return;
    if (!pagination || !pagination.hasMore || !productId) return;

    set({ isLoadingMore: true });
    try {
      const response = await listProductReviews(productId, pagination.page + 1, PAGE_SIZE);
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
