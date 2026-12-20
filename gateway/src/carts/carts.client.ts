import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import { ROLE, type Role } from '../auth/roles';
import { BAZAAR_CARTS_UPSTREAM } from './carts.openapi';
import type { AddCartItemRequestDto, CartItemsResponseDto, UpdateCartItemRequestDto } from './dto';

@Injectable()
export class CartsClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('CARTS_UPSTREAM_URL', 'CARTS_AUDIENCE');
  }

  private identity(
    userId: string,
    profileId: number,
    role: Role | undefined,
  ): Record<string, string> {
    const upstreamRole = role === ROLE.SUPERADMIN ? ROLE.ADMIN : (role ?? ROLE.CUSTOMER);
    return {
      'X-User-ID': userId,
      'X-User-Profile-ID': String(profileId),
      'X-User-Role': upstreamRole,
    };
  }

  getMyCart(
    userId: string,
    profileId: number,
    role: Role | undefined,
  ): Promise<CartItemsResponseDto> {
    return this.upstream.get<CartItemsResponseDto>(
      BAZAAR_CARTS_UPSTREAM.getMyCart.path,
      this.identity(userId, profileId, role),
    );
  }

  clearMyCart(
    userId: string,
    profileId: number,
    role: Role | undefined,
  ): Promise<CartItemsResponseDto> {
    return this.upstream.delete<CartItemsResponseDto>(
      BAZAAR_CARTS_UPSTREAM.clearMyCart.path,
      this.identity(userId, profileId, role),
    );
  }

  addItemToMyCart(
    userId: string,
    profileId: number,
    role: Role | undefined,
    body: AddCartItemRequestDto,
  ): Promise<CartItemsResponseDto> {
    return this.upstream.post<CartItemsResponseDto>(
      BAZAAR_CARTS_UPSTREAM.addItemToMyCart.path,
      body,
      this.identity(userId, profileId, role),
    );
  }

  updateItemInMyCart(
    userId: string,
    profileId: number,
    role: Role | undefined,
    productId: string,
    body: UpdateCartItemRequestDto,
  ): Promise<CartItemsResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_CARTS_UPSTREAM.updateItemInMyCart.path, {
      product_id: productId,
    });
    return this.upstream.put<CartItemsResponseDto>(
      path,
      body,
      this.identity(userId, profileId, role),
    );
  }

  removeItemFromMyCart(
    userId: string,
    profileId: number,
    role: Role | undefined,
    productId: string,
  ): Promise<CartItemsResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_CARTS_UPSTREAM.removeItemFromMyCart.path, {
      product_id: productId,
    });
    return this.upstream.delete<CartItemsResponseDto>(path, this.identity(userId, profileId, role));
  }
}
