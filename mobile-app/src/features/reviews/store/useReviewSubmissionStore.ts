import { create } from 'zustand';
import { getApiErrorMessage } from '../../../services/api';
import {
  createProductReview,
  createSellerReview,
  getMyProductReviewsForOrder,
  getMySellerReviewsForOrder,
} from '../services/reviewService';
import {
  CreateProductReviewInput,
  CreateSellerReviewInput,
  ProductReview,
  SellerReview,
} from '../types';

export const productReviewKey = (orderId: string, productId: string) => `${orderId}:${productId}`;
export const sellerReviewKey = (orderId: string, sellerId: string) => `${orderId}:${sellerId}`;

interface ReviewSubmissionStore {
  isSubmitting: boolean;
  error: string | null;
  // Existing reviews left by the current buyer, keyed by order+product / order+seller.
  // Populated both from the backend (loadForOrder) and after a successful submit,
  // so the order screen can hide the "leave a review" action and show the review left.
  productReviews: Record<string, ProductReview>;
  sellerReviews: Record<string, SellerReview>;
  loadForOrder: (orderId: string) => Promise<void>;
  submitProductReview: (input: CreateProductReviewInput) => Promise<boolean>;
  submitSellerReview: (input: CreateSellerReviewInput) => Promise<boolean>;
  clearError: () => void;
}

export const useReviewSubmissionStore = create<ReviewSubmissionStore>((set) => ({
  isSubmitting: false,
  error: null,
  productReviews: {},
  sellerReviews: {},

  loadForOrder: async (orderId) => {
    try {
      const [products, sellers] = await Promise.all([
        getMyProductReviewsForOrder(orderId),
        getMySellerReviewsForOrder(orderId),
      ]);
      set((s) => {
        const productReviews = { ...s.productReviews };
        products.forEach((r) => {
          productReviews[productReviewKey(r.orderId, r.productId)] = r;
        });
        const sellerReviews = { ...s.sellerReviews };
        sellers.forEach((r) => {
          sellerReviews[sellerReviewKey(r.orderId, r.sellerId)] = r;
        });
        return { productReviews, sellerReviews };
      });
    } catch {
      // Non-critical: if reviews can't be loaded, the screen still works and
      // a duplicate submit is rejected by the backend (409).
    }
  },

  submitProductReview: async (input) => {
    set({ isSubmitting: true, error: null });
    try {
      const review = await createProductReview(input);
      set((s) => ({
        productReviews: {
          ...s.productReviews,
          [productReviewKey(input.orderId, input.productId)]: review,
        },
      }));
      return true;
    } catch (err) {
      set({ error: getApiErrorMessage(err, 'Could not submit your review. Please try again.') });
      return false;
    } finally {
      set({ isSubmitting: false });
    }
  },

  submitSellerReview: async (input) => {
    set({ isSubmitting: true, error: null });
    try {
      const review = await createSellerReview(input);
      set((s) => ({
        sellerReviews: {
          ...s.sellerReviews,
          [sellerReviewKey(input.orderId, input.sellerId)]: review,
        },
      }));
      return true;
    } catch (err) {
      set({ error: getApiErrorMessage(err, 'Could not submit your review. Please try again.') });
      return false;
    } finally {
      set({ isSubmitting: false });
    }
  },

  clearError: () => set({ error: null }),
}));
