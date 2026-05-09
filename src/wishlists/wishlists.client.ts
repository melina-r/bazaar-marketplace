import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import type { Role } from '../auth/roles';
import { BAZAAR_WISHLISTS_UPSTREAM } from './wishlists.openapi';
import type { AddWishlistItemRequestDto, WishlistItemsResponseDto } from './dto';


@Injectable()
export class WishlistsClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('WISHLISTS_UPSTREAM_URL', 'WISHLISTS_AUDIENCE');
  }

  private identity(profileId: number, role: Role | undefined): Record<string, string> {
    const headers: Record<string, string> = { 'X-User-Profile-ID': String(profileId) };
    if (role) {
      headers['X-User-Role'] = role;
    }
    return headers;
  }

  getMyWishlist(profileId: number, role: Role | undefined): Promise<WishlistItemsResponseDto> {
    return this.upstream.get<WishlistItemsResponseDto>(
      BAZAAR_WISHLISTS_UPSTREAM.getMyWishlist.path,
      this.identity(profileId, role),
    );
  }

  addItemToMyWishlist(
    profileId: number,
    role: Role | undefined,
    body: AddWishlistItemRequestDto,
  ): Promise<WishlistItemsResponseDto> {
    return this.upstream.post<WishlistItemsResponseDto>(
      BAZAAR_WISHLISTS_UPSTREAM.addItemToMyWishlist.path,
      body,
      this.identity(profileId, role),
    );
  }

  removeItemFromMyWishlist(
    profileId: number,
    role: Role | undefined,
    productId: string,
  ): Promise<WishlistItemsResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_WISHLISTS_UPSTREAM.removeItemFromMyWishlist.path, {
      product_id: productId,
    });
    return this.upstream.delete<WishlistItemsResponseDto>(path, this.identity(profileId, role));
  }
}
