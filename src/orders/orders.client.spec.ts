import { OrdersClient } from './orders.client';
import { MetricsInterval } from './dto';

describe('OrdersClient', () => {
  const upstream = {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    buildPath: jest.fn((template: string, params: Record<string, string | number>) =>
      template.replace(/\{(\w+)\}/g, (_, key: string) => String(params[key])),
    ),
  };

  const factory = {
    forUpstream: jest.fn(() => upstream),
  } as never;

  function newClient() {
    return new OrdersClient(factory);
  }

  const customer = {
    'X-User-ID': 'u1',
    'X-User-Profile-ID': '42',
    'X-User-Role': 'customer',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    upstream.get.mockResolvedValue({});
    upstream.post.mockResolvedValue({});
    upstream.put.mockResolvedValue({});
  });

  it('se construye apuntando al upstream de orders', () => {
    newClient();
    expect(factory.forUpstream).toHaveBeenCalledWith('ORDERS_UPSTREAM_URL', 'ORDERS_AUDIENCE');
  });

  describe('identidad / X-User-Role', () => {
    it('reenvia X-User-ID, X-User-Profile-ID y X-User-Role tal cual para customer', async () => {
      await newClient().createCheckout('u1', 42, 'customer', {
        shippingAddress: 'calle 1',
        successUrl: 'ok',
        cancelUrl: 'no',
      });

      expect(upstream.post).toHaveBeenCalledWith(
        '/orders/checkout',
        { shippingAddress: 'calle 1', successUrl: 'ok', cancelUrl: 'no' },
        customer,
      );
    });

    it('mapea superadmin -> admin hacia el upstream', async () => {
      await newClient().adminListOrders('admin-uid', 0, 'superadmin', {});

      expect(upstream.get).toHaveBeenCalledWith('/admin/orders', {
        'X-User-ID': 'admin-uid',
        'X-User-Profile-ID': '0',
        'X-User-Role': 'admin',
      });
    });

    it('usa customer por default cuando no hay rol', async () => {
      await newClient().listMyOrders('u1', 42, undefined, {});

      expect(upstream.get).toHaveBeenCalledWith('/orders/me', customer);
    });
  });

  describe('query strings', () => {
    it('omite el query string cuando no hay parametros en listMyOrders', async () => {
      await newClient().listMyOrders('u1', 42, 'customer', {});
      expect(upstream.get).toHaveBeenCalledWith('/orders/me', customer);
    });

    it('arma page/pageSize/status en listMyOrders', async () => {
      await newClient().listMyOrders('u1', 42, 'customer', {
        page: 2,
        pageSize: 10,
        status: 'PAID',
      });
      expect(upstream.get).toHaveBeenCalledWith(
        '/orders/me?page=2&pageSize=10&status=PAID',
        customer,
      );
    });

    it('arma el query string en adminListOrders', async () => {
      await newClient().adminListOrders('admin-uid', 0, 'admin', { page: 1, status: 'SHIPPED' });
      expect(upstream.get).toHaveBeenCalledWith(
        '/admin/orders?page=1&status=SHIPPED',
        expect.objectContaining({ 'X-User-Role': 'admin' }),
      );
    });

    it('arma page/pageSize/status en getMyFulfillments', async () => {
      await newClient().getMyFulfillments('u1', 42, 'customer', {
        page: 3,
        pageSize: 25,
        status: 'PREPARING',
      });

      expect(upstream.get).toHaveBeenCalledWith(
        '/sales/me?page=3&pageSize=25&status=PREPARING',
        customer,
      );
    });

    it('arma startDate/endDate/interval en getOrderMetrics', async () => {
      await newClient().getOrderMetrics('admin-uid', 0, 'admin', {
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: '2026-12-31T23:59:59.999Z',
        interval: MetricsInterval.MONTHLY,
      });
      expect(upstream.get).toHaveBeenCalledWith(
        '/metrics/orders?startDate=2026-01-01T00%3A00%3A00.000Z&endDate=2026-12-31T23%3A59%3A59.999Z&interval=monthly',
        expect.objectContaining({ 'X-User-Role': 'admin' }),
      );
    });
  });

  describe('path params (buildPath)', () => {
    it('interpola order_id en getOrderById', async () => {
      await newClient().getOrderById('u1', 42, 'customer', 7);
      expect(upstream.buildPath).toHaveBeenCalledWith('/orders/{order_id}', { order_id: 7 });
      expect(upstream.get).toHaveBeenCalledWith('/orders/7', customer);
    });

    it('interpola order_id en getOrderHistory', async () => {
      await newClient().getOrderHistory('u1', 42, 'customer', 7);
      expect(upstream.get).toHaveBeenCalledWith('/orders/7/history', customer);
    });

    it('interpola order_id en las rutas admin', async () => {
      const client = newClient();
      await client.adminGetOrderById('admin-uid', 0, 'admin', 9);
      await client.adminGetOrderHistory('admin-uid', 0, 'admin', 9);
      expect(upstream.get).toHaveBeenCalledWith('/admin/orders/9', expect.anything());
      expect(upstream.get).toHaveBeenCalledWith('/admin/orders/9/history', expect.anything());
    });

    it('interpola fulfillment_id en getFulfillment', async () => {
      await newClient().getFulfillment('u1', 42, 'customer', 3);
      expect(upstream.get).toHaveBeenCalledWith('/fulfillments/3', customer);
    });
  });

  describe('transiciones de fulfillment (PUT)', () => {
    it('prepare manda PUT con body undefined', async () => {
      await newClient().prepareFulfillment('u1', 42, 'customer', 3);
      expect(upstream.put).toHaveBeenCalledWith('/fulfillments/3/prepare', undefined, customer);
    });

    it('confirm-delivery manda PUT con body undefined', async () => {
      await newClient().confirmFulfillmentDelivery('u1', 42, 'customer', 3);
      expect(upstream.put).toHaveBeenCalledWith(
        '/fulfillments/3/confirm-delivery',
        undefined,
        customer,
      );
    });

    it('ship manda PUT con el body de tracking', async () => {
      await newClient().shipFulfillment('u1', 42, 'customer', 3, { trackingCode: 'ABC123' });
      expect(upstream.put).toHaveBeenCalledWith(
        '/fulfillments/3/ship',
        { trackingCode: 'ABC123' },
        customer,
      );
    });
  });
});
