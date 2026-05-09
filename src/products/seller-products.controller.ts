import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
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
  ApiTags,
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
    @UploadedFiles() images: Express.Multer.File[],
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
    @UploadedFiles() images: Express.Multer.File[],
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
