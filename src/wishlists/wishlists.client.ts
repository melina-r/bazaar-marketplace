import { BadRequestException, Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import { BAZAAR_WISHLISTS_UPSTREAM } from './wishlists.openapi';
import type { WishlistItemsEnrichedResponseDto, WishlistItemsResponseDto } from './dto';
import { ROLE, type Role } from '../auth/roles';

@Injectable()
export class WishlistsClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('WISHLISTS_UPSTREAM_URL', 'WISHLISTS_AUDIENCE');
  }

  async getMyWishlist(
    userId: string,
    profileId: number,
    role: Role | undefined,
  ): Promise<WishlistItemsResponseDto> {
    const headers = this.identity(userId, profileId, role);
    return this.upstream.get<WishlistItemsResponseDto>(
      BAZAAR_WISHLISTS_UPSTREAM.getMyWishlist.path,
      headers,
    );
  }

  async getMyWishlistItems(
    userId: string,
    profileId: number,
    role: Role | undefined,
  ): Promise<WishlistItemsEnrichedResponseDto> {
    const headers = this.identity(userId, profileId, role);
    return this.upstream.get<WishlistItemsEnrichedResponseDto>(
      BAZAAR_WISHLISTS_UPSTREAM.getMyWishlistItems.path,
      headers,
    );
  }

  async addItemToWishlist(
    userId: string,
    productId: string,
    profileId: number,
    role: Role | undefined,
  ): Promise<WishlistItemsResponseDto> {
    const headers = this.identity(userId, profileId, role);
    return this.upstream.post<WishlistItemsResponseDto>(
      BAZAAR_WISHLISTS_UPSTREAM.addItemToMyWishlist.path,
      { productId },
      headers,
    );
  }

  async removeItemFromWishlist(
    userId: string,
    productId: string,
    profileId: number,
    role: Role | undefined,
  ): Promise<WishlistItemsResponseDto> {
    const headers = this.identity(userId, profileId, role);
    const template = BAZAAR_WISHLISTS_UPSTREAM.removeItemFromMyWishlist.path;
    const path = this.upstream.buildPath(template, { product_id: productId });
    return this.upstream.delete<WishlistItemsResponseDto>(path, headers);
  }

  private identity(
    userId: string,
    profileId: number,
    role: Role | undefined,
  ): Record<string, string> {
    const missing: string[] = [];
    if (!userId) missing.push('userId');
    if (profileId === undefined || profileId === null) missing.push('profileId');

    if (missing.length > 0) {
      throw new BadRequestException(
        `Missing authenticated identity for wishlists upstream: ${missing.join(', ')}`,
      );
    }

    const upstreamRole = role === ROLE.SUPERADMIN ? ROLE.ADMIN : (role ?? ROLE.CUSTOMER);
    return {
      'X-User-ID': userId,
      'X-User-Profile-ID': String(profileId),
      'X-User-Role': upstreamRole,
    };
  }
}
