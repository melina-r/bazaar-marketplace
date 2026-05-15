import { api } from '../../../services/api';
import { requireAuthToken } from '../../../services/requireAuthToken';
import { WishlistItemsResponse, WishlistViewResponse } from '../types';

export const getWishlistItems = async (): Promise<WishlistViewResponse> => {
  const token = await requireAuthToken();
  const response = await api.get<WishlistViewResponse>('/api/wishlists/me/items', { authToken: token });
  // Gateway wraps response in 'data' field; normalize to 'items'
  return {
    data: response.data || [],
    total: response.total,
  };
};

export const getWishlist = async (): Promise<WishlistItemsResponse> => {
  const token = await requireAuthToken();
  return api.get<WishlistItemsResponse>('/api/wishlists/me', { authToken: token });
}

export const addItem = async (productId: string): Promise<WishlistItemsResponse> => {
  const token = await requireAuthToken();
  return api.post<WishlistItemsResponse>('/api/wishlists/me/items', { productId }, { authToken: token });
};

export const removeItem = async (productId: string): Promise<WishlistItemsResponse> => {
  const token = await requireAuthToken();
  return api.delete<WishlistItemsResponse>(`/api/wishlists/me/items/${encodeURIComponent(productId)}`, {
    authToken: token,
  });
};

