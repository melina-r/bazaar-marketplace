import { CartsClient } from './carts.client';

describe('CartsClient', () => {
  const upstream = {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    buildPath: jest.fn((template: string, params: Record<string, string>) =>
      template.replace('{product_id}', params.product_id),
    ),
  };

  const factory = {
    forUpstream: jest.fn(() => upstream),
  } as never;

  function newClient() {
    return new CartsClient(factory);
  }

  beforeEach(() => {
    jest.clearAllMocks();
    upstream.get.mockResolvedValue({ data: [] });
  });

  it('manda X-User-Role customer cuando role es customer', async () => {
    await newClient().getMyCart('u1', 42, 'customer');

    expect(upstream.get).toHaveBeenCalledWith('/carts/me', {
      'X-User-ID': 'u1',
      'X-User-Profile-ID': '42',
      'X-User-Role': 'customer',
    });
  });

  it('manda X-User-Role admin cuando role es admin', async () => {
    await newClient().getMyCart('admin-uid', 7, 'admin');

    expect(upstream.get).toHaveBeenCalledWith('/carts/me', {
      'X-User-ID': 'admin-uid',
      'X-User-Profile-ID': '7',
      'X-User-Role': 'admin',
    });
  });

  it('mapea superadmin -> admin hacia el upstream', async () => {
    await newClient().getMyCart('super-uid', 0, 'superadmin');

    expect(upstream.get).toHaveBeenCalledWith('/carts/me', {
      'X-User-ID': 'super-uid',
      'X-User-Profile-ID': '0',
      'X-User-Role': 'admin',
    });
  });

  it('defaultea a customer cuando role es undefined', async () => {
    await newClient().getMyCart('u1', 42, undefined);

    expect(upstream.get).toHaveBeenCalledWith('/carts/me', {
      'X-User-ID': 'u1',
      'X-User-Profile-ID': '42',
      'X-User-Role': 'customer',
    });
  });
});
