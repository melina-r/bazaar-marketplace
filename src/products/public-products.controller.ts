import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../profiles/dto';
import { ProductDetailResponseDto } from './dto';
import { ProductsClient } from './products.client';

@ApiTags('Products')
@Controller('api')
export class PublicProductsController {
  constructor(private readonly products: ProductsClient) {}

  @Get('products/:product_id')
  @ApiOperation({ summary: 'Get a product by id' })
  @ApiParam({ name: 'product_id', type: Number })
  @ApiOkResponse({ type: ProductDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Product not found', type: ErrorResponseDto })
  getProduct(@Param('product_id', ParseIntPipe) product_id: number) {
    return this.products.getProduct(product_id);
  }
}
