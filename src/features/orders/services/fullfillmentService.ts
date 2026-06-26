import { api } from '../../../services/api';
import { requireAuthToken } from '../../../services/requireAuthToken';
import { FulfillmentDetail, ListMyFulfillmentsParams, ListMyFulfillmentsResponse } from '../types';


export const listMyFulfillments = async ({
  page,
  pageSize,
  status,
}: ListMyFulfillmentsParams): Promise<ListMyFulfillmentsResponse> => {
  const token = await requireAuthToken();
  const searchParams = new URLSearchParams();

  if (page !== undefined) searchParams.set('page', String(page));
  if (pageSize !== undefined) searchParams.set('pageSize', String(pageSize));
  if (status) searchParams.set('status', status);

  const queryString = searchParams.toString();
  const response = await api.get<ListMyFulfillmentsResponse>(
    `/api/fulfillments/me${queryString ? `?${queryString}` : ''}`,
    {
      authToken: token
    },
  );

  return response;
};

export const getFulfillmentById = async (
  fulfillmentId: number,
): Promise<FulfillmentDetail> => {
  const token = await requireAuthToken();
  return api.get<FulfillmentDetail>(`/api/fulfillments/${fulfillmentId}`, {
    authToken: token
  });
};

// CONFIRMED -> PREPARING (vendedor)
export const prepareFulfillment = async (
  fulfillmentId: number,
): Promise<FulfillmentDetail> => {
  const token = await requireAuthToken();
  return api.put<FulfillmentDetail>(`/api/fulfillments/${fulfillmentId}/prepare`, undefined, {
    authToken: token,
  });
};

// PREPARING -> SHIPPED (vendedor), con código de seguimiento opcional
export const shipFulfillment = async (
  fulfillmentId: number,
  trackingCode?: string | null,
): Promise<FulfillmentDetail> => {
  const token = await requireAuthToken();
  return api.put<FulfillmentDetail>(
    `/api/fulfillments/${fulfillmentId}/ship`,
    { trackingCode: trackingCode ?? null },
    { authToken: token },
  );
};

// SHIPPED -> DELIVERED (comprador confirma la entrega)
export const confirmFulfillmentDelivery = async (
  fulfillmentId: number,
): Promise<FulfillmentDetail> => {
  const token = await requireAuthToken();
  return api.put<FulfillmentDetail>(
    `/api/fulfillments/${fulfillmentId}/confirm-delivery`,
    undefined,
    { authToken: token },
  );
};