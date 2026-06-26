

export type OrderSummary = {
  id: number;
  buyerId: string;
  totalAmount: number;
  status: string;
  createdAt: string;
};

export type ListOrdersPagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};

export type ListMyOrdersResponse = {
  data: OrderSummary[];
  pagination: ListOrdersPagination;
};

export type OrderItem = {
  id: number;
  sellerId: string;
  productId: string;
  title: string;
  quantity: number;
  unitPrice: number;
};

export type OrderFulfillment = {
  id: number;
  sellerId: string;
  status: string;
  trackingCode: string | null;
  createdAt: string;
  updatedAt: string;
};

export type OrderDetail = {
  id: number;
  buyerId: string;
  totalAmount: number;
  status: string;
  shippingAddress: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  fulfillments: OrderFulfillment[];
};

export type OrderHistoryEvent = {
  level: string;
  fromStatus: unknown;
  toStatus: string;
  actorType: string;
  actorId: unknown;
  createdAt: string;
};

export type OrderHistoryResponse = {
  events: OrderHistoryEvent[];
};


export type ListMyOrdersParams = {
  page?: number;
  pageSize?: number;
  status?: string;
};


export type FulfillmentSummary = {
  id: number;
  orderId: number;
  buyerId: string;
  status: string;
  trackingCode: unknown; 
  shippingAddress: string;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
};

export type ListFulfillmentsPagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};

export type ListMyFulfillmentsResponse = {
  data: FulfillmentSummary[];
  pagination: ListFulfillmentsPagination;
};

export type FulfillmentItem = {
  id: number;
  sellerId: string;
  productId: string;
  title: string;
  quantity: number;
  unitPrice: number;
};

export type FulfillmentDetail = {
  id: number;
  orderId: number;
  sellerId: string;
  status: string;
  trackingCode: string | null;
  shippingAddress: string;
  buyerName: string;
  totalAmount: number;
  items: FulfillmentItem[];
  createdAt: string;
  updatedAt: string;
};


export type ListMyFulfillmentsParams = {
  page?: number;
  pageSize?: number;
  status?: string;
};

