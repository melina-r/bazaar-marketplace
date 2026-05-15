import { ProductStatus } from '../../products/types';

export type CartItem = {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  title: string;
  unitPrice: number;
  imageUris: string[];
  stock: number;
  status: ProductStatus;
  lineTotal: number;
  createdAt: string;
  updatedAt: string;
};

export type Cart = {
  items: CartItem[];
  total: number;
};

export type AddToCartParams = {
  productId: string;
  quantity: number;
};

export type UpdateCartItemParams = {
  quantity: number;
};

export type CartItemsResponse = {
  data: CartItem[];
  total: number;
};
