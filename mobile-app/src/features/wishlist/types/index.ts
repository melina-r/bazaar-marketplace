export type WishlistEntry = {
  id: number;
  userId: string;
  productId: string;
  createdAt: string;
  updatedAt: string;
};

export type WishlistItemsResponse = {
  data: WishlistEntry[];
  total?: number;
};

export type WishlistItemDetails = {
  id: string;
  productId: string;
  title: string;
  unitPrice: number;
  imageUris: string[];
  stock: number;
  status: string;
};

export type WishlistItem = WishlistItemDetails;

export type WishlistViewResponse = {
  data?: WishlistItemDetails[];
  items?: WishlistItemDetails[];
  total?: number;
};