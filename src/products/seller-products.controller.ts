import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { ApiProductsIdentityHeaders } from '../auth/products-identity-headers.swagger';
import { ProfileResolverGuard } from '../profiles/profile-resolver.guard';
import type { RequestWithProfile } from '../profiles/request-with-profile';
import { ErrorResponseDto } from '../profiles/dto';
import {
  CreateProductMultipartRequestDto,
  CreateProductRequestDto,
  MultipleProductsResponseDto,
  ProductDetailResponseDto,
  UpdateProductRequestDto,
  UpdateProductMultipartRequestDto,
} from './dto';
import { ProductsClient } from './products.client';
import type { ProductMultipartImageFile } from './product-upload.types';

function parseProductIdsQuery(ids: string | string[] | undefined): number[] {
  if (ids === undefined) return [];
  const values = Array.isArray(ids) ? ids : [ids];
  return values
    .map((v) => Number.parseInt(String(v), 10))
    .filter((n) => Number.isFinite(n) && !Number.isNaN(n));
}

@ApiTags('Products')
@ApiBearerAuth('firebase')
@Controller('api')
@UseGuards(FirebaseAuthGuard, ProfileResolverGuard)
@ApiUnauthorizedResponse({ description: 'User profile not found or blocked' })
export class SellerProductsController {
  constructor(private readonly products: ProductsClient) {}

  @Get('products/me')
  @ApiProductsIdentityHeaders()
  @ApiOperation({ summary: 'Get products of the authenticated user' })
  @ApiOkResponse({ type: MultipleProductsResponseDto })
  getMyProducts(@Req() req: RequestWithProfile) {
    return this.products.getMyProducts(req.user!.uid, req.profileId, req.user!.role);
  }

  @Get('products/by-ids')
  @ApiProductsIdentityHeaders()
  @ApiOperation({
    summary: 'Bulk-fetch products by id',
    description: 'Reenvía a GET /products del upstream con el query repetido ids.',
  })
  @ApiQuery({ name: 'ids', required: true, type: Number, isArray: true })
  @ApiOkResponse({ type: MultipleProductsResponseDto })
  getProductsByIds(
    @Req() req: RequestWithProfile,
    @Query('ids') ids: string | string[] | undefined,
  ) {
    const productIds = parseProductIdsQuery(ids);
    if (productIds.length === 0) {
      throw new BadRequestException('Se requiere al menos un ids numérico en query');
    }
    return this.products.getProductsByIds(req.user!.uid, req.profileId, req.user!.role, productIds);
  }

  @Post('products')
  @ApiProductsIdentityHeaders()
  @ApiOperation({ summary: 'Create a new product' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: CreateProductMultipartRequestDto })
  @ApiCreatedResponse({ type: ProductDetailResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  @UseInterceptors(FilesInterceptor('images'))
  createProduct(
    @Req() req: RequestWithProfile,
    @Body() body: CreateProductRequestDto,
    @UploadedFiles() images: ProductMultipartImageFile[],
  ) {
    return this.products.createProduct(
      req.user!.uid,
      req.profileId,
      req.user!.role,
      body,
      images ?? [],
    );
  }

  @Put('products/:product_id')
  @ApiProductsIdentityHeaders()
  @ApiOperation({ summary: 'Update an existing product' })
  @ApiParam({ name: 'product_id', type: Number })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UpdateProductMultipartRequestDto })
  @ApiOkResponse({ type: ProductDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Product not found', type: ErrorResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  @UseInterceptors(FilesInterceptor('images'))
  updateProduct(
    @Req() req: RequestWithProfile,
    @Param('product_id', ParseIntPipe) product_id: number,
    @Body() body: UpdateProductRequestDto,
    @UploadedFiles() images: ProductMultipartImageFile[],
  ) {
    return this.products.updateProduct(
      req.user!.uid,
      req.profileId,
      req.user!.role,
      product_id,
      body,
      images ?? [],
    );
  }
}
