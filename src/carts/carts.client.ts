import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import type { Role } from '../auth/roles';
import { BAZAAR_CARTS_UPSTREAM } from './carts.openapi';
import type { AddCartItemRequestDto, CartItemsResponseDto, UpdateCartItemRequestDto } from './dto';

@Injectable()
export class CartsClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('CARTS_UPSTREAM_URL', 'CARTS_AUDIENCE');
  }

  private identity(userId: string, role: Role): Record<string, string> {
    return { 'X-User-ID': userId, 'X-User-Role': role };
  }

  getMyCart(userId: string, role: Role): Promise<CartItemsResponseDto> {
    return this.upstream.get<CartItemsResponseDto>(
      BAZAAR_CARTS_UPSTREAM.getMyCart.path,
      this.identity(userId, role),
    );
  }

  clearMyCart(userId: string, role: Role): Promise<CartItemsResponseDto> {
    return this.upstream.delete<CartItemsResponseDto>(
      BAZAAR_CARTS_UPSTREAM.clearMyCart.path,
      this.identity(userId, role),
    );
  }

  addItemToMyCart(
    userId: string,
    role: Role,
    body: AddCartItemRequestDto,
  ): Promise<CartItemsResponseDto> {
    return this.upstream.post<CartItemsResponseDto>(
      BAZAAR_CARTS_UPSTREAM.addItemToMyCart.path,
      body,
      this.identity(userId, role),
    );
  }

  updateItemInMyCart(
    userId: string,
    role: Role,
    productId: string,
    body: UpdateCartItemRequestDto,
  ): Promise<CartItemsResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_CARTS_UPSTREAM.updateItemInMyCart.path, {
      product_id: productId,
    });
    return this.upstream.put<CartItemsResponseDto>(path, body, this.identity(userId, role));
  }

  removeItemFromMyCart(
    userId: string,
    role: Role,
    productId: string,
  ): Promise<CartItemsResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_CARTS_UPSTREAM.removeItemFromMyCart.path, {
      product_id: productId,
    });
    return this.upstream.delete<CartItemsResponseDto>(path, this.identity(userId, role));
  }
}
