export type Product = {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  seller: string;
  imageUris: string[];
  isNew?: boolean;
};

export type ProductStatus = 'active' | 'paused' | 'blocked';
export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export type Listing = Product & {
  status: ProductStatus;
  stockStatus: StockStatus;
  stockCount?: number;
};

export type ProductResponse = { data: Product };
export type ListingsResponse = { data: Listing[] };

// ── Catalog ────────────────────────────────────

export type ProductListItem = {
  id: number;
  category: string;
  title: string;
  unitPrice: number;
  imageUri: string;
  createdAt: string;
};

export type ProductListPagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};

export type ProductListResponse = {
  data: ProductListItem[];
  pagination: ProductListPagination;
};

export type CatalogSort = 'recent' | 'priceAsc' | 'priceDesc';

export type CatalogQuery = {
  page?: number;
  pageSize?: number;
  searchTerm?: string;
  categories?: string[];
  minPrice?: number;
  maxPrice?: number;
  sort?: CatalogSort;
};

export type ProductImageFile = {
  uri: string;
  name?: string;
  type?: string;
};

export type UpdateProductRequest = {
  title: string;
  description: string;
  category: string;
  unitPrice: number;
  stock: number;
  status: string;
  existingImageUris: string[];
  imageOrder?: string[];
  images?: ProductImageFile[];
};

export type CreateProductRequest = {
  title: string;
  description: string;
  category: string;
  unitPrice: number;
  initialStock: number;
  status?: string;
  images: ProductImageFile[];
};