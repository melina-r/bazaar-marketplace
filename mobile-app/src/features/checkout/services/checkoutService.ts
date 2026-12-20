import * as Linking from 'expo-linking';
import { api } from '../../../services/api';
import { requireAuthToken } from '../../../services/requireAuthToken';
import { CreateCheckoutRequest } from '../types';

type CheckoutResponse = {
  orderId: number;
  // Link de pago que el servicio de Pagos genera y Orders nos devuelve.
  paymentLink: string;
};

export const createCheckout = async (params: CreateCheckoutRequest): Promise<string> => {
  const token = await requireAuthToken();

  const response = await api.post<CheckoutResponse>(
    '/api/orders/checkout',
    {
      shippingAddress: params.shippingAddress,
      successUrl: Linking.createURL('payment/success'),
      cancelUrl: Linking.createURL('payment/cancel'),
    },
    { authToken: token }
  );

  if (!response.paymentLink) {
    throw new Error('Checkout URL not found in response');
  }

  return response.paymentLink;
};

export const retryOrderCheckout = async (orderId: number): Promise<string> => {
  const token = await requireAuthToken();

  const response = await api.post<CheckoutResponse>(
    `/api/orders/${orderId}/checkout`,
    {
      successUrl: Linking.createURL('payment/success'),
      cancelUrl: Linking.createURL('payment/cancel'),
    },
    { authToken: token }
  );

  if (!response.paymentLink) {
    throw new Error('Checkout URL not found in response');
  }

  return response.paymentLink;
};
