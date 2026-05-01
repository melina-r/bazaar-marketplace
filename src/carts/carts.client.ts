import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import { BAZAAR_CARTS_UPSTREAM } from './carts.openapi';
import type { AddCartItemRequestDto, CartItemsResponseDto, UpdateCartItemRequestDto } from './dto';

const UPSTREAM_ROLE = 'customer';

@Injectable()
export class CartsClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('CARTS_UPSTREAM_URL', 'CARTS_AUDIENCE');
  }

  private identity(userId: string): Record<string, string> {
    return { 'X-User-ID': userId, 'X-User-Role': UPSTREAM_ROLE };
  }

  getMyCart(userId: string): Promise<CartItemsResponseDto> {
    return this.upstream.request<CartItemsResponseDto>({
      method: 'GET',
      path: BAZAAR_CARTS_UPSTREAM.getMyCart.path,
      headers: this.identity(userId),
    });
  }

  clearMyCart(userId: string): Promise<CartItemsResponseDto> {
    return this.upstream.request<CartItemsResponseDto>({
      method: 'DELETE',
      path: BAZAAR_CARTS_UPSTREAM.clearMyCart.path,
      headers: this.identity(userId),
    });
  }

  addItemToMyCart(userId: string, body: AddCartItemRequestDto): Promise<CartItemsResponseDto> {
    return this.upstream.request<CartItemsResponseDto>({
      method: 'POST',
      path: BAZAAR_CARTS_UPSTREAM.addItemToMyCart.path,
      headers: this.identity(userId),
      body,
    });
  }

  updateItemInMyCart(
    userId: string,
    productId: string,
    body: UpdateCartItemRequestDto,
  ): Promise<CartItemsResponseDto> {
    const path = BAZAAR_CARTS_UPSTREAM.updateItemInMyCart.path.replace(
      '{product_id}',
      encodeURIComponent(productId),
    );
    return this.upstream.request<CartItemsResponseDto>({
      method: 'PUT',
      path,
      headers: this.identity(userId),
      body,
    });
  }

  removeItemFromMyCart(userId: string, productId: string): Promise<CartItemsResponseDto> {
    const path = BAZAAR_CARTS_UPSTREAM.removeItemFromMyCart.path.replace(
      '{product_id}',
      encodeURIComponent(productId),
    );
    return this.upstream.request<CartItemsResponseDto>({
      method: 'DELETE',
      path,
      headers: this.identity(userId),
    });
  }
}
