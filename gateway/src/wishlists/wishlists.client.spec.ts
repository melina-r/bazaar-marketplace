import { BadRequestException } from '@nestjs/common';
import { WishlistsClient } from './wishlists.client';

describe('WishlistsClient', () => {
  const upstream = {
    get: jest.fn(),
    post: jest.fn(),
    delete: jest.fn(),
    buildPath: jest.fn((template: string, params: Record<string, string>) =>
      template.replace('{product_id}', params.product_id),
    ),
  };

  const factory = {
    forUpstream: jest.fn(() => upstream),
  } as never;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('reenvia X-User-ID, X-User-Profile-ID y X-User-Role en GET/POST/DELETE', async () => {
    upstream.get.mockResolvedValue({ data: [] });
    upstream.post.mockResolvedValue({ data: [] });
    upstream.delete.mockResolvedValue({ data: [] });

    const client = new WishlistsClient(factory);

    await client.getMyWishlist('u1', 42, 'customer');
    await client.addItemToWishlist('u1', '123', 42, 'customer');
    await client.removeItemFromWishlist('u1', '123', 42, 'customer');

    expect(upstream.get).toHaveBeenCalledWith('/wishlists/me', {
      'X-User-ID': 'u1',
      'X-User-Profile-ID': '42',
      'X-User-Role': 'customer',
    });
    expect(upstream.post).toHaveBeenCalledWith(
      '/wishlists/me/items',
      { productId: '123' },
      {
        'X-User-ID': 'u1',
        'X-User-Profile-ID': '42',
        'X-User-Role': 'customer',
      },
    );
    expect(upstream.delete).toHaveBeenCalledWith('/wishlists/me/items/123', {
      'X-User-ID': 'u1',
      'X-User-Profile-ID': '42',
      'X-User-Role': 'customer',
    });
  });

  it('falla de forma controlada si falta identidad antes de llamar al downstream', async () => {
    const client = new WishlistsClient(factory);

    await expect(client.getMyWishlist(undefined, 42, 'customer')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(upstream.get).not.toHaveBeenCalled();
  });

  it('mapea superadmin -> admin hacia el upstream', async () => {
    upstream.get.mockResolvedValue({ data: [] });
    const client = new WishlistsClient(factory);

    await client.getMyWishlist('admin-uid', 0, 'superadmin');

    expect(upstream.get).toHaveBeenCalledWith('/wishlists/me', {
      'X-User-ID': 'admin-uid',
      'X-User-Profile-ID': '0',
      'X-User-Role': 'admin',
    });
  });

  it('defaultea a customer cuando role es undefined, sin lanzar', async () => {
    upstream.get.mockResolvedValue({ data: [] });
    const client = new WishlistsClient(factory);

    await client.getMyWishlist('u1', 42, undefined);

    expect(upstream.get).toHaveBeenCalledWith('/wishlists/me', {
      'X-User-ID': 'u1',
      'X-User-Profile-ID': '42',
      'X-User-Role': 'customer',
    });
  });
});
