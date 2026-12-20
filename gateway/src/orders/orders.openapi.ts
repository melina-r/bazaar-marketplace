export const BAZAAR_ORDERS_UPSTREAM = {
  createCheckout: { method: 'post', path: '/orders/checkout' },
  requestPaymentForOrder: { method: 'post', path: '/orders/{order_id}/checkout' },
  listMyOrders: { method: 'get', path: '/orders/me' },
  getMyFulfillments: { method: 'get', path: '/sales/me' }, //TODO: corregir path en el upstream a /fulfillments/me
  getSellerTransactionsCount: { method: 'get', path: '/sales/{seller_id}/transactions-count' },
  getOrderById: { method: 'get', path: '/orders/{order_id}' },
  getOrderHistory: { method: 'get', path: '/orders/{order_id}/history' },
  getFulfillment: { method: 'get', path: '/fulfillments/{fulfillment_id}' },
  prepareFulfillment: { method: 'put', path: '/fulfillments/{fulfillment_id}/prepare' },
  shipFulfillment: { method: 'put', path: '/fulfillments/{fulfillment_id}/ship' },
  confirmFulfillmentDelivery: {
    method: 'put',
    path: '/fulfillments/{fulfillment_id}/confirm-delivery',
  },
  adminListOrders: { method: 'get', path: '/admin/orders' },
  adminGetOrderById: { method: 'get', path: '/admin/orders/{order_id}' },
  adminGetOrderHistory: { method: 'get', path: '/admin/orders/{order_id}/history' },
  getOrderMetrics: { method: 'get', path: '/metrics/orders' },
  getTopSellingProducts: { method: 'get', path: '/metrics/top-products' },
} as const;

export type BazaarOrdersUpstreamOperation =
  (typeof BAZAAR_ORDERS_UPSTREAM)[keyof typeof BAZAAR_ORDERS_UPSTREAM];
