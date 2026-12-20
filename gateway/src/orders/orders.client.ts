import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import { ROLE, type Role } from '../auth/roles';
import { BAZAAR_ORDERS_UPSTREAM } from './orders.openapi';
import type {
  CheckoutRequestDto,
  CheckoutResponseDto,
  FulfillmentDetailResponseDto,
  MetricsInterval,
  OrderDetailResponseDto,
  OrderHistoryResponseDto,
  OrderMetricsResponseDto,
  OrdersListResponseDto,
  RequestPaymentLinkRequestDto,
  SalesListResponseDto,
  ShipFulfillmentRequestDto,
  SingleSellerTransactionsCountResponseDto,
  TopSellingProductsResponseDto,
} from './dto';

export type ListMyOrdersQuery = {
  page?: number;
  pageSize?: number;
  status?: string;
};

export type AdminListOrdersQuery = {
  page?: number;
  pageSize?: number;
  status?: string;
  orderId?: string;
};

export type OrderMetricsQuery = {
  startDate: string;
  endDate: string;
  interval: MetricsInterval;
};

export type TopSellingProductsQuery = {
  startDate: string;
  endDate: string;
  page?: number;
  pageSize?: number;
};

export type ListMyFulfillmentsQuery = {
  page?: number;
  pageSize?: number;
  status?: string;
};

@Injectable()
export class OrdersClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('ORDERS_UPSTREAM_URL', 'ORDERS_AUDIENCE');
  }

  private identity(
    userId: string,
    profileId: number,
    role: Role | undefined,
  ): Record<string, string> {
    const upstreamRole = role === ROLE.SUPERADMIN ? ROLE.ADMIN : (role ?? ROLE.CUSTOMER);
    return {
      'X-User-ID': userId,
      'X-User-Profile-ID': String(profileId),
      'X-User-Role': upstreamRole,
    };
  }

  createCheckout(
    userId: string,
    profileId: number,
    role: Role | undefined,
    body: CheckoutRequestDto,
  ): Promise<CheckoutResponseDto> {
    return this.upstream.post<CheckoutResponseDto>(
      BAZAAR_ORDERS_UPSTREAM.createCheckout.path,
      body,
      this.identity(userId, profileId, role),
    );
  }

  requestPaymentForOrder(
    userId: string,
    profileId: number,
    role: Role | undefined,
    orderId: number,
    body: RequestPaymentLinkRequestDto,
  ): Promise<CheckoutResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_ORDERS_UPSTREAM.requestPaymentForOrder.path, {
      order_id: orderId,
    });
    return this.upstream.post<CheckoutResponseDto>(
      path,
      body,
      this.identity(userId, profileId, role),
    );
  }

  listMyOrders(
    userId: string,
    profileId: number,
    role: Role | undefined,
    query: ListMyOrdersQuery,
  ): Promise<OrdersListResponseDto> {
    const search = new URLSearchParams();
    if (query.page !== undefined) search.set('page', String(query.page));
    if (query.pageSize !== undefined) search.set('pageSize', String(query.pageSize));
    if (query.status !== undefined) search.set('status', query.status);
    const qs = search.toString();
    const path = qs
      ? `${BAZAAR_ORDERS_UPSTREAM.listMyOrders.path}?${qs}`
      : BAZAAR_ORDERS_UPSTREAM.listMyOrders.path;
    return this.upstream.get<OrdersListResponseDto>(path, this.identity(userId, profileId, role));
  }

  getOrderById(
    userId: string,
    profileId: number,
    role: Role | undefined,
    orderId: number,
  ): Promise<OrderDetailResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_ORDERS_UPSTREAM.getOrderById.path, {
      order_id: orderId,
    });
    return this.upstream.get<OrderDetailResponseDto>(path, this.identity(userId, profileId, role));
  }

  getOrderHistory(
    userId: string,
    profileId: number,
    role: Role | undefined,
    orderId: number,
  ): Promise<OrderHistoryResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_ORDERS_UPSTREAM.getOrderHistory.path, {
      order_id: orderId,
    });
    return this.upstream.get<OrderHistoryResponseDto>(path, this.identity(userId, profileId, role));
  }

  getMyFulfillments(
    userId: string,
    profileId: number,
    role: Role | undefined,
    query: ListMyFulfillmentsQuery,
  ): Promise<SalesListResponseDto> {
    const search = new URLSearchParams();
    if (query.page !== undefined) search.set('page', String(query.page));
    if (query.pageSize !== undefined) search.set('pageSize', String(query.pageSize));
    if (query.status !== undefined) search.set('status', query.status);
    const qs = search.toString();
    const path = qs
      ? `${BAZAAR_ORDERS_UPSTREAM.getMyFulfillments.path}?${qs}`
      : BAZAAR_ORDERS_UPSTREAM.getMyFulfillments.path;
    return this.upstream.get<SalesListResponseDto>(path, this.identity(userId, profileId, role));
  }

  // Público: el conteo de transacciones de un vendedor es información de perfil público,
  // por lo que no requiere identidad del solicitante (igual que el rating de reviews).
  getSellerTransactionsCount(sellerId: string): Promise<SingleSellerTransactionsCountResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_ORDERS_UPSTREAM.getSellerTransactionsCount.path, {
      seller_id: sellerId,
    });
    return this.upstream.get<SingleSellerTransactionsCountResponseDto>(path);
  }

  getFulfillment(
    userId: string,
    profileId: number,
    role: Role | undefined,
    fulfillmentId: number,
  ): Promise<FulfillmentDetailResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_ORDERS_UPSTREAM.getFulfillment.path, {
      fulfillment_id: fulfillmentId,
    });
    return this.upstream.get<FulfillmentDetailResponseDto>(
      path,
      this.identity(userId, profileId, role),
    );
  }

  prepareFulfillment(
    userId: string,
    profileId: number,
    role: Role | undefined,
    fulfillmentId: number,
  ): Promise<FulfillmentDetailResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_ORDERS_UPSTREAM.prepareFulfillment.path, {
      fulfillment_id: fulfillmentId,
    });
    return this.upstream.put<FulfillmentDetailResponseDto>(
      path,
      undefined,
      this.identity(userId, profileId, role),
    );
  }

  shipFulfillment(
    userId: string,
    profileId: number,
    role: Role | undefined,
    fulfillmentId: number,
    body: ShipFulfillmentRequestDto,
  ): Promise<FulfillmentDetailResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_ORDERS_UPSTREAM.shipFulfillment.path, {
      fulfillment_id: fulfillmentId,
    });
    return this.upstream.put<FulfillmentDetailResponseDto>(
      path,
      body,
      this.identity(userId, profileId, role),
    );
  }

  confirmFulfillmentDelivery(
    userId: string,
    profileId: number,
    role: Role | undefined,
    fulfillmentId: number,
  ): Promise<FulfillmentDetailResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_ORDERS_UPSTREAM.confirmFulfillmentDelivery.path, {
      fulfillment_id: fulfillmentId,
    });
    return this.upstream.put<FulfillmentDetailResponseDto>(
      path,
      undefined,
      this.identity(userId, profileId, role),
    );
  }

  adminListOrders(
    userId: string,
    profileId: number,
    role: Role | undefined,
    query: AdminListOrdersQuery,
  ): Promise<OrdersListResponseDto> {
    const search = new URLSearchParams();
    if (query.page !== undefined) search.set('page', String(query.page));
    if (query.pageSize !== undefined) search.set('pageSize', String(query.pageSize));
    if (query.status !== undefined) search.set('status', query.status);
    if (query.orderId !== undefined) search.set('orderId', query.orderId);
    const qs = search.toString();
    const path = qs
      ? `${BAZAAR_ORDERS_UPSTREAM.adminListOrders.path}?${qs}`
      : BAZAAR_ORDERS_UPSTREAM.adminListOrders.path;
    return this.upstream.get<OrdersListResponseDto>(path, this.identity(userId, profileId, role));
  }

  adminGetOrderById(
    userId: string,
    profileId: number,
    role: Role | undefined,
    orderId: number,
  ): Promise<OrderDetailResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_ORDERS_UPSTREAM.adminGetOrderById.path, {
      order_id: orderId,
    });
    return this.upstream.get<OrderDetailResponseDto>(path, this.identity(userId, profileId, role));
  }

  adminGetOrderHistory(
    userId: string,
    profileId: number,
    role: Role | undefined,
    orderId: number,
  ): Promise<OrderHistoryResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_ORDERS_UPSTREAM.adminGetOrderHistory.path, {
      order_id: orderId,
    });
    return this.upstream.get<OrderHistoryResponseDto>(path, this.identity(userId, profileId, role));
  }

  getOrderMetrics(
    userId: string,
    profileId: number,
    role: Role | undefined,
    query: OrderMetricsQuery,
  ): Promise<OrderMetricsResponseDto> {
    const params = new URLSearchParams({
      startDate: query.startDate,
      endDate: query.endDate,
      interval: query.interval,
    });
    const path = `${BAZAAR_ORDERS_UPSTREAM.getOrderMetrics.path}?${params.toString()}`;
    return this.upstream.get<OrderMetricsResponseDto>(path, this.identity(userId, profileId, role));
  }

  getTopSellingProducts(
    userId: string,
    profileId: number,
    role: Role | undefined,
    query: TopSellingProductsQuery,
  ): Promise<TopSellingProductsResponseDto> {
    const params = new URLSearchParams({
      startDate: query.startDate,
      endDate: query.endDate,
    });
    if (query.page !== undefined) params.set('page', String(query.page));
    if (query.pageSize !== undefined) params.set('pageSize', String(query.pageSize));
    const path = `${BAZAAR_ORDERS_UPSTREAM.getTopSellingProducts.path}?${params.toString()}`;
    return this.upstream.get<TopSellingProductsResponseDto>(
      path,
      this.identity(userId, profileId, role),
    );
  }
}
