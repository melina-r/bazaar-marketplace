import { Controller, Get, Inject, Param, ParseIntPipe, Query, Req } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { ProfilesClient } from '../profiles/profiles.client';
import { ErrorResponseDto } from '../profiles/dto';
import { TOKEN_VERIFIER, type TokenVerifier } from '../auth/token-verifier.interface';
import { ProductListResponseDto, ProductCategory, ProductDetailResponseDto, CatalogSort } from './dto';
import { ProductsClient, type CatalogQuery, type UserIdentity } from './products.client';

@ApiTags('Products')
@Controller('api')
export class PublicProductsController {
  constructor(
    private readonly products: ProductsClient,
    private readonly profiles: ProfilesClient,
    @Inject(TOKEN_VERIFIER) private readonly tokens: TokenVerifier,
  ) {}

  /** Identidad best-effort: cualquier problema (token inválido, perfil bloqueado/no encontrado) degrada a anónimo en vez de romper un endpoint público. */
  private async resolveIdentity(req: Request): Promise<UserIdentity | undefined> {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) return undefined;

    const idToken = header.slice('Bearer '.length).trim();
    if (!idToken) return undefined;

    try {
      const user = await this.tokens.verifyIdToken(idToken);
      const profile = await this.profiles.requireMyUserProfile(user.uid, user.role);
      return {
        userId: user.uid,
        profileId: profile.data.id,
        role: user.role,
      };
    } catch {
      return undefined;
    }
  }

  @Get('catalog')
  @ApiBearerAuth('firebase')
  @ApiOperation({ summary: 'Browse the catalog with filters, search and pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  // searchTerm filtra el catálogo por coincidencia en title o description del producto.
  @ApiQuery({ name: 'searchTerm', required: false, type: String })
  @ApiQuery({ name: 'categories', required: false, isArray: true, enum: ProductCategory })
  @ApiQuery({ name: 'minPrice', required: false, type: Number })
  @ApiQuery({ name: 'maxPrice', required: false, type: Number })
  @ApiQuery({ name: 'sort', required: false, enum: CatalogSort })
  @ApiOkResponse({ type: ProductListResponseDto })
  async getCatalog(@Req() req: Request, @Query() query: CatalogQuery) {
    return this.products.getCatalog(query, await this.resolveIdentity(req));
  }

  @Get('products/seller/:seller_id')
  @ApiBearerAuth('firebase')
  @ApiOperation({ summary: "List a seller's active, in-stock products (paginated)" })
  @ApiParam({ name: 'seller_id', type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiOkResponse({ type: ProductListResponseDto })
  async getSellerListings(
    @Req() req: Request,
    @Param('seller_id') sellerId: string,
    @Query() query: CatalogQuery,
  ) {
    return this.products.getSellerListings(sellerId, query, await this.resolveIdentity(req));
  }

  @Get('products/:product_id')
  @ApiOperation({ summary: 'Get a product by id' })
  @ApiParam({ name: 'product_id', type: Number })
  @ApiOkResponse({ type: ProductDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Product not found', type: ErrorResponseDto })
  getProduct(@Param('product_id', ParseIntPipe) product_id: number) {
    return this.products.getProduct(product_id);
  }
}
