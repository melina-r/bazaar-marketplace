import { api } from '../../../services/api';
import { requireAuthToken } from '../../../services/requireAuthToken';
import { ListMyOrdersParams, ListMyOrdersResponse, OrderDetail, OrderHistoryResponse } from '../types';

export const listMyOrders = async ({
  page,
  pageSize,
  status,
}: ListMyOrdersParams): Promise<ListMyOrdersResponse> => {
  const token = await requireAuthToken();
  const searchParams = new URLSearchParams();

  if (page !== undefined) searchParams.set('page', String(page));
  if (pageSize !== undefined) searchParams.set('pageSize', String(pageSize));
  if (status) searchParams.set('status', status);

  const queryString = searchParams.toString();
  const response = await api.get<ListMyOrdersResponse>(
    `/api/orders/me${queryString ? `?${queryString}` : ''}`,
    {
      authToken: token
    },
  );

  return response;
};

export const getOrderById = async (
  orderId: number,
): Promise<OrderDetail> => {
  const token = await requireAuthToken();
  return api.get<OrderDetail>(`/api/orders/${orderId}`, {
    authToken: token
  });
};

export const getOrderHistory = async (
  orderId: number,
): Promise<OrderHistoryResponse> => {
  const token = await requireAuthToken();
  return api.get<OrderHistoryResponse>(`/api/orders/${orderId}/history`, {
    authToken: token
  });
};
