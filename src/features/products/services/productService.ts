import { api } from '../../../services/api';
import { requireAuthToken } from '../../../services/requireAuthToken';
import {
  ProductListItem,
  CatalogQuery,
  ProductListResponse,
  CreateProductRequest,
  Listing,
  Product,
  ProductImageFile,
  ProductResponse,
  ProductStatus,
  StockStatus,
  UpdateProductRequest,
} from '../types';

const LOW_STOCK_THRESHOLD = 5;

type SellerProductDto = {
  id: number;
  sellerId: string;
  category: string;
  title: string;
  description: string;
  imageUris: string[];
  unitPrice: number;
  stock: number;
  status: string;
};

function mapStockStatus(stock: number): StockStatus {
  if (stock === 0) return 'out_of_stock';
  if (stock <= LOW_STOCK_THRESHOLD) return 'low_stock';
  return 'in_stock';
}

const buildCatalogQueryString = (query: CatalogQuery): string => {
  const params = new URLSearchParams();

  if (query.page !== undefined) params.set('page', String(query.page));
  if (query.pageSize !== undefined) params.set('pageSize', String(query.pageSize));
  if (query.searchTerm !== undefined && query.searchTerm !== '') params.set('searchTerm', query.searchTerm);
  if (query.minPrice !== undefined) params.set('minPrice', String(query.minPrice));
  if (query.maxPrice !== undefined) params.set('maxPrice', String(query.maxPrice));
  if (query.sort !== undefined) params.set('sort', query.sort);
  if (query.categories) {
    for (const category of query.categories) params.append('categories', category);
  }

  return params.toString();
};

export const getCatalog = async (query: CatalogQuery = {}): Promise<ProductListResponse> => {
  const qs = buildCatalogQueryString(query);
  const path = qs ? `/api/catalog?${qs}` : '/api/catalog';

  try {
    const token = await requireAuthToken();
    return api.get<ProductListResponse>(path, { authToken: token });
  } catch (error) {
    console.log('Failed to fetch catalog with auth, retrying without auth', error);
    return api.get<ProductListResponse>(path);
  }
};

const toProduct = (p: SellerProductDto): Product => ({
  id: String(p.id),
  title: p.title,
  description: p.description,
  price: p.unitPrice,
  category: p.category,
  seller: p.sellerId,
  imageUris: p.imageUris,
});

export const getProductById = async (id: string): Promise<Listing> => {
  const dto = await api.get<SellerProductDto>(`/api/products/${id}`);
  return {
    ...toProduct(dto),
    status: dto.status as ProductStatus,
    stockStatus: mapStockStatus(dto.stock),
    stockCount: dto.stock,
  };
};

// Gateway expects multipart/form-data: each image goes as a `images` field whose
// value RN serialises into a multipart file part using { uri, name, type }.
const appendImage = (form: FormData, image: ProductImageFile, index: number) => {
  const name = image.name ?? `image-${index}.jpg`;
  const type = image.type ?? 'image/jpeg';
  form.append('images', { uri: image.uri, name, type } as unknown as Blob);
};

export const createProduct = async (params: CreateProductRequest): Promise<Product> => {
  const token = await requireAuthToken();
  const form = new FormData();
  form.append('title', params.title);
  form.append('description', params.description);
  form.append('category', params.category);
  form.append('unitPrice', String(params.unitPrice));
  form.append('initialStock', String(params.initialStock));
  if (params.status) form.append('status', params.status);
  params.images.forEach((image, i) => appendImage(form, image, i));

  // Gateway -> products forward of multipart with images can exceed the default 15s.
  const response = await api.post<ProductResponse>('/api/products', form, {
    authToken: token,
    timeoutMs: 60000,
  });
  return response.data;
};

export const updateProduct = async (id: string, params: UpdateProductRequest): Promise<Product> => {
  const token = await requireAuthToken();
  const form = new FormData();
  form.append('title', params.title);
  form.append('description', params.description);
  form.append('category', params.category);
  form.append('unitPrice', String(params.unitPrice));
  form.append('stock', String(params.stock));
  form.append('status', params.status);
  for (const uri of params.existingImageUris) form.append('existingImageUris', uri);
  if (params.imageOrder) {
    for (const token of params.imageOrder) form.append('imageOrder', token);
  }
  params.images?.forEach((image, i) => appendImage(form, image, i));

  const response = await api.put<ProductResponse>(`/api/products/${id}`, form, {
    authToken: token,
  });
  return response.data;
};

// Page size is capped at 50 upstream; page through to gather every listing.
const SELLER_LISTINGS_PAGE_SIZE = 50;
const MAX_LISTINGS_PAGES = 50; // safety cap against an unbounded loop

const catalogItemToProduct = (item: ProductListItem, sellerId: string): Product => ({
  id: String(item.id),
  title: item.title,
  description: '',
  price: item.unitPrice,
  category: item.category,
  seller: sellerId,
  imageUris: item.imageUri ? [item.imageUri] : [],
});

const fetchSellerListingsPage = async (sellerId: string, page: number): Promise<ProductListResponse> => {
  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(SELLER_LISTINGS_PAGE_SIZE),
  }).toString();
  const path = `/api/products/seller/${encodeURIComponent(sellerId)}?${qs}`;
  try {
    const token = await requireAuthToken();
    return api.get<ProductListResponse>(path, { authToken: token });
  } catch (error) {
    console.log('Failed to fetch seller listings with auth, retrying without auth', error);
    return api.get<ProductListResponse>(path);
  }
};

// Lists a seller's active, in-stock products via the dedicated seller endpoint.
export const getProductsBySeller = async (sellerId: string): Promise<Product[]> => {
  const out: Product[] = [];
  let page = 1;
  for (let i = 0; i < MAX_LISTINGS_PAGES; i++) {
    const res = await fetchSellerListingsPage(sellerId, page);
    out.push(...res.data.map((item) => catalogItemToProduct(item, sellerId)));
    if (!res.pagination.hasMore) break;
    page += 1;
  }
  return out;
};

export const getSellerListings = async (): Promise<Listing[]> => {
  const token = await requireAuthToken();
  const response = await api.get<{ data: SellerProductDto[] }>('/api/products/me', {
    authToken: token,
  });
  return response.data.map((p) => ({
    id: String(p.id),
    title: p.title,
    description: p.description,
    price: p.unitPrice,
    category: p.category,
    seller: p.sellerId,
    imageUris: p.imageUris,
    status: p.status as ProductStatus,
    stockStatus: mapStockStatus(p.stock),
    stockCount: p.stock,
  }));
};
