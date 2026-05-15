import { api } from '../../../services/api';
import { requireAuthToken } from '../../../services/requireAuthToken';
import {
  AddToCartParams,
  CartItemsResponse,
  UpdateCartItemParams,
} from '../types';

export const getCart = async (): Promise<CartItemsResponse> => {
  const token = await requireAuthToken();
  return api.get<CartItemsResponse>('/api/carts/me', { authToken: token });
};

export const addItem = async (params: AddToCartParams): Promise<CartItemsResponse> => {
  const token = await requireAuthToken();
  return api.post<CartItemsResponse>('/api/carts/me/items', params, { authToken: token });
};

export const updateItem = async (
  productId: string,
  params: UpdateCartItemParams,
): Promise<CartItemsResponse> => {
  const token = await requireAuthToken();
  return api.put<CartItemsResponse>(
    `/api/carts/me/items/${encodeURIComponent(productId)}`,
    params,
    { authToken: token },
  );
};

export const removeItem = async (productId: string): Promise<CartItemsResponse> => {
  const token = await requireAuthToken();
  return api.delete<CartItemsResponse>(
    `/api/carts/me/items/${encodeURIComponent(productId)}`,
    { authToken: token },
  );
};

export const clearCart = async (): Promise<CartItemsResponse> => {
  const token = await requireAuthToken();
  return api.delete<CartItemsResponse>('/api/carts/me', { authToken: token });
};
