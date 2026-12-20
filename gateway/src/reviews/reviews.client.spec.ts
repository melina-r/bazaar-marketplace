import { ReviewsClient } from './reviews.client';

describe('ReviewsClient', () => {
  const upstream = {
    get: jest.fn(),
    post: jest.fn(),
    buildPath: jest.fn((template: string, params: Record<string, string>) =>
      Object.entries(params).reduce(
        (acc, [key, value]) => acc.replace(`{${key}}`, value),
        template,
      ),
    ),
  };

  const factory = {
    forUpstream: jest.fn(() => upstream),
  } as never;

  function newClient() {
    return new ReviewsClient(factory);
  }

  const body = { orderId: 'order-1', productId: 'prod-1', score: 5, comment: 'Great product' };

  beforeEach(() => {
    jest.clearAllMocks();
    upstream.post.mockResolvedValue({});
  });

  it('manda X-User-Role customer cuando role es customer', async () => {
    await newClient().createProductReview('u1', 42, 'customer', body);

    expect(upstream.post).toHaveBeenCalledWith('/product-reviews', body, {
      'X-User-ID': 'u1',
      'X-User-Profile-ID': '42',
      'X-User-Role': 'customer',
    });
  });

  it('manda X-User-Role admin cuando role es admin', async () => {
    await newClient().createProductReview('admin-uid', 7, 'admin', body);

    expect(upstream.post).toHaveBeenCalledWith('/product-reviews', body, {
      'X-User-ID': 'admin-uid',
      'X-User-Profile-ID': '7',
      'X-User-Role': 'admin',
    });
  });

  it('mapea superadmin -> admin hacia el upstream', async () => {
    await newClient().createProductReview('super-uid', 0, 'superadmin', body);

    expect(upstream.post).toHaveBeenCalledWith('/product-reviews', body, {
      'X-User-ID': 'super-uid',
      'X-User-Profile-ID': '0',
      'X-User-Role': 'admin',
    });
  });

  it('defaultea a customer cuando role es undefined', async () => {
    await newClient().createProductReview('u1', 42, undefined, body);

    expect(upstream.post).toHaveBeenCalledWith('/product-reviews', body, {
      'X-User-ID': 'u1',
      'X-User-Profile-ID': '42',
      'X-User-Role': 'customer',
    });
  });
});
