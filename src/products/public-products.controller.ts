import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../profiles/dto';
import { CatalogResponseDto, ProductCategory, ProductDetailResponseDto, CatalogSort } from './dto';
import { ProductsClient } from './products.client';
import type { CatalogQuery } from './products.client';

@ApiTags('Products')
@Controller('api')
export class PublicProductsController {
  constructor(private readonly products: ProductsClient) {}

  @Get('catalog')
  @ApiOperation({ summary: 'Browse the catalog with filters, search and pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  // searchTerm filtra el catálogo por coincidencia en title o description del producto.
  @ApiQuery({ name: 'searchTerm', required: false, type: String })
  @ApiQuery({ name: 'categories', required: false, isArray: true, enum: ProductCategory })
  @ApiQuery({ name: 'minPrice', required: false, type: Number })
  @ApiQuery({ name: 'maxPrice', required: false, type: Number })
  @ApiQuery({ name: 'sort', required: false, enum: CatalogSort })
  @ApiOkResponse({ type: CatalogResponseDto })
  getCatalog(@Query() query: CatalogQuery) {
    return this.products.getCatalog(query);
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
