import { create } from 'zustand';
import { getProductById } from '../services/productService';

// Las órdenes/fulfillments no traen la imagen del producto (solo productId),
// así que la resolvemos contra el servicio de productos y la cacheamos por id.
interface ProductImagesState {
  images: Record<string, string | undefined>;
  ensureImages: (productIds: string[]) => Promise<void>;
}

export const useProductImagesStore = create<ProductImagesState>((set, get) => ({
  images: {},

  ensureImages: async (productIds) => {
    const { images } = get();
    const missing = Array.from(new Set(productIds)).filter(
      (id) => id && !(id in images),
    );
    if (missing.length === 0) return;

    const results = await Promise.all(
      missing.map(async (id) => {
        try {
          const product = await getProductById(id);
          return [id, product.imageUris?.[0]] as const;
        } catch {
          return [id, undefined] as const;
        }
      }),
    );

    set((state) => ({
      images: { ...state.images, ...Object.fromEntries(results) },
    }));
  },
}));
