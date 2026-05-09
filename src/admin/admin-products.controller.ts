import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { ApiProductsIdentityHeaders } from '../auth/products-identity-headers.swagger';
import { ROLE } from '../auth/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ProfileResolverGuard } from '../profiles/profile-resolver.guard';
import type { RequestWithProfile } from '../profiles/request-with-profile';
import { ErrorResponseDto } from '../profiles/dto';
import {
  AdminProductResponseDto,
  AdminUpdateProductRequestDto,
  MultipleAdminProductsResponseDto,
} from '../products/dto';
import { ProductsClient } from '../products/products.client';

@ApiTags('Admin — Products')
@ApiBearerAuth('firebase')
@Controller('api/admin/products')
@UseGuards(FirebaseAuthGuard, ProfileResolverGuard, RolesGuard)
@Roles(ROLE.ADMIN, ROLE.SUPERADMIN)
export class AdminProductsController {
  constructor(private readonly products: ProductsClient) {}

  @Get()
  @ApiProductsIdentityHeaders()
  @ApiOperation({ summary: 'List all products (admin, paginado)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiOkResponse({ type: MultipleAdminProductsResponseDto })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  listAdminProducts(
    @Req() req: RequestWithProfile,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ): Promise<MultipleAdminProductsResponseDto> {
    const pageNum = page !== undefined ? Number.parseInt(page, 10) : undefined;
    const pageSizeNum = pageSize !== undefined ? Number.parseInt(pageSize, 10) : undefined;
    return this.products.adminListProducts(req.user!.uid, req.profileId, req.user!.role, {
      page: Number.isFinite(pageNum) ? pageNum : undefined,
      pageSize: Number.isFinite(pageSizeNum) ? pageSizeNum : undefined,
    });
  }

  @Get(':product_id')
  @ApiProductsIdentityHeaders()
  @ApiOperation({ summary: 'Get a product by id (admin)' })
  @ApiParam({ name: 'product_id', type: Number })
  @ApiOkResponse({ type: AdminProductResponseDto })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  getAdminProduct(
    @Req() req: RequestWithProfile,
    @Param('product_id', ParseIntPipe) product_id: number,
  ): Promise<AdminProductResponseDto> {
    return this.products.adminGetProduct(req.user!.uid, req.profileId, req.user!.role, product_id);
  }

  @Put(':product_id')
  @ApiProductsIdentityHeaders()
  @ApiOperation({ summary: 'Update a product (admin)' })
  @ApiParam({ name: 'product_id', type: Number })
  @ApiBody({ type: AdminUpdateProductRequestDto })
  @ApiOkResponse({ type: AdminProductResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  updateAdminProduct(
    @Req() req: RequestWithProfile,
    @Param('product_id', ParseIntPipe) product_id: number,
    @Body() body: AdminUpdateProductRequestDto,
  ): Promise<AdminProductResponseDto> {
    return this.products.adminUpdateProduct(
      req.user!.uid,
      req.profileId,
      req.user!.role,
      product_id,
      body,
    );
  }
}
