import { create } from 'zustand';
import * as productService from '../features/products/services/productService';
import {
  ProductListItem,
  ProductListPagination,
  CatalogQuery,
  Product,
} from '../features/products/types';
import { getApiErrorMessage } from '../services/api';

const NEW_THRESHOLD_DAYS = 14;

const isRecent = (createdAt: string): boolean => {
  const created = new Date(createdAt).getTime();
  if (Number.isNaN(created)) return false;
  const ageMs = Date.now() - created;
  return ageMs <= NEW_THRESHOLD_DAYS * 24 * 60 * 60 * 1000;
};

const toProduct = (item: ProductListItem): Product => ({
  id: String(item.id),
  title: item.title,
  description: '',
  price: item.unitPrice,
  category: item.category,
  seller: '',
  imageUris: item.imageUri ? [item.imageUri] : [],
  isNew: isRecent(item.createdAt),
});

const PAGE_SIZE = 20;

interface ProductsStore {
  products: Product[];
  pagination: ProductListPagination | null;
  query: CatalogQuery;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
  lastFetchedAt: number | null;
  lastFetchKey: string | null;
  fetchProducts: (options?: { force?: boolean }) => Promise<void>;
  loadMore: () => Promise<void>;
  setQuery: (next: Partial<CatalogQuery>) => Promise<void>;
}

const PRODUCTS_TTL_MS = 30_000;

export const useProductsStore = create<ProductsStore>((set, get) => ({
  products: [],
  pagination: null,
  query: { pageSize: PAGE_SIZE },
  isLoading: false,
  isLoadingMore: false,
  error: null,
  lastFetchedAt: null,
  lastFetchKey: null,

  fetchProducts: async (options) => {
    const query = { ...get().query, page: 1, pageSize: PAGE_SIZE };
    const key = JSON.stringify(query ?? {});
    const now = Date.now();
    if (
      !options?.force &&
      get().lastFetchedAt !== null &&
      get().lastFetchKey === key &&
      now - get().lastFetchedAt! < PRODUCTS_TTL_MS
    ) {
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await productService.getCatalog(query);
      set({
        products: response.data.map(toProduct),
        pagination: response.pagination,
        query,
        lastFetchedAt: Date.now(),
        lastFetchKey: key,
      });
    } catch (err) {
      set({ error: getApiErrorMessage(err, 'Could not load products.') });
    } finally {
      set({ isLoading: false });
    }
  },

  loadMore: async () => {
    const { pagination, isLoading, isLoadingMore, query } = get();
    if (isLoading || isLoadingMore) return;
    if (!pagination || !pagination.hasMore) return;

    set({ isLoadingMore: true, error: null });
    try {
      const nextQuery = { ...query, page: pagination.page + 1, pageSize: PAGE_SIZE };
      const response = await productService.getCatalog(nextQuery);
      set((state) => ({
        products: [...state.products, ...response.data.map(toProduct)],
        pagination: response.pagination,
        query: nextQuery,
      }));
    } catch (err) {
      set({ error: getApiErrorMessage(err, 'Could not load more products.') });
    } finally {
      set({ isLoadingMore: false });
    }
  },

  setQuery: async (next) => {
    set((state) => ({ query: { ...state.query, ...next, page: 1 } }));
    await get().fetchProducts();
  },
}));
