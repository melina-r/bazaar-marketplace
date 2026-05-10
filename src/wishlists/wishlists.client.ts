import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import { BAZAAR_WISHLISTS_UPSTREAM } from './wishlists.openapi';
import type { WishlistItemsResponseDto } from './dto';
import type { Role } from '../auth/roles';

@Injectable()
export class WishlistsClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream(
      'WISHLISTS_UPSTREAM_URL',
      'WISHLISTS_AUDIENCE',
    );
  }

  async getMyWishlist(
    profileId: number,
    role: Role | undefined,
  ): Promise<WishlistItemsResponseDto> {
    const headers = this.identity(profileId, role);
    return this.upstream.get<WishlistItemsResponseDto>(
      BAZAAR_WISHLISTS_UPSTREAM.getMyWishlist.path,
      headers,
    );
  }

  async addItemToWishlist(
    productId: string,
    profileId: number,
    role: Role | undefined,
  ): Promise<WishlistItemsResponseDto> {
    const headers = this.identity(profileId, role);
    return this.upstream.post<WishlistItemsResponseDto>(
      BAZAAR_WISHLISTS_UPSTREAM.addItemToMyWishlist.path,
      { productId },
      headers,
    );
  }

  async removeItemFromWishlist(
    productId: string,
    profileId: number,
    role: Role | undefined,
  ): Promise<WishlistItemsResponseDto> {
    const headers = this.identity(profileId, role);
    const template = BAZAAR_WISHLISTS_UPSTREAM.removeItemFromMyWishlist.path;
    const path = this.upstream.buildPath(template, { product_id: productId });
    return this.upstream.delete<WishlistItemsResponseDto>(path, headers);
  }

  private identity(
    profileId: number,
    role: Role | undefined,
  ): Record<string, string> {
    const headers: Record<string, string> = { 'X-User-Profile-ID': String(profileId) };
    if (role) {
      headers['X-User-Role'] = role;
    }
    return headers;
  }
}
