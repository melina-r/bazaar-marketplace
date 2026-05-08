import { Body, Controller, Get, Param, ParseIntPipe, Post, Put, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { ApiProductsIdentityHeaders } from '../auth/products-identity-headers.swagger';
import { ProfileResolverGuard } from '../profiles/profile-resolver.guard';
import type { RequestWithProfile } from '../profiles/request-with-profile';
import { ErrorResponseDto } from '../profiles/dto';
import {
  CreateProductRequestDto,
  MultipleProductsResponseDto,
  ProductDetailResponseDto,
  UpdateProductRequestDto,
} from './dto';
import { ProductsClient } from './products.client';

@ApiTags('Products')
@ApiBearerAuth('firebase')
@Controller('api')
@UseGuards(FirebaseAuthGuard, ProfileResolverGuard)
export class SellerProductsController {
  constructor(private readonly products: ProductsClient) {}

  @Get('products/me')
  @ApiProductsIdentityHeaders()
  @ApiOperation({ summary: 'Get products of the authenticated user' })
  @ApiOkResponse({ type: MultipleProductsResponseDto })
  getMyProducts(@Req() req: RequestWithProfile) {
    return this.products.getMyProducts(req.user!.uid, req.profileId, req.user!.role);
  }

  @Post('products')
  @ApiProductsIdentityHeaders()
  @ApiOperation({ summary: 'Create a new product' })
  @ApiBody({ type: CreateProductRequestDto })
  @ApiCreatedResponse({ type: ProductDetailResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  createProduct(@Req() req: RequestWithProfile, @Body() body: CreateProductRequestDto) {
    return this.products.createProduct(req.user!.uid, req.profileId, req.user!.role, body);
  }

  @Put('products/:product_id')
  @ApiProductsIdentityHeaders()
  @ApiOperation({ summary: 'Update an existing product' })
  @ApiParam({ name: 'product_id', type: Number })
  @ApiBody({ type: UpdateProductRequestDto })
  @ApiOkResponse({ type: ProductDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Product not found', type: ErrorResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  updateProduct(
    @Req() req: RequestWithProfile,
    @Param('product_id', ParseIntPipe) product_id: number,
    @Body() body: UpdateProductRequestDto,
  ) {
    return this.products.updateProduct(
      req.user!.uid,
      req.profileId,
      req.user!.role,
      product_id,
      body,
    );
  }
}
