import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { ApiCartIdentityHeaders } from '../auth/cart-identity-headers.swagger';
import { ROLE } from '../auth/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ProfileResolverGuard } from '../profiles/profile-resolver.guard';
import type { RequestWithProfile } from '../profiles/request-with-profile';
import { CartsClient } from './carts.client';
import {
  AddCartItemRequestDto,
  CartItemsResponseDto,
  ErrorResponseDto,
  UpdateCartItemRequestDto,
} from './dto';

@ApiTags('Carts')
@ApiBearerAuth('firebase')
@Controller('api/carts')
@UseGuards(FirebaseAuthGuard, RolesGuard, ProfileResolverGuard)
@Roles(ROLE.CUSTOMER)
@ApiForbiddenResponse({ description: 'Solo usuarios con rol customer pueden operar el carrito.' })
@ApiUnauthorizedResponse({ description: 'User profile not found or blocked' })
export class CartsController {
  constructor(private readonly carts: CartsClient) {}

  @Get('me')
  @ApiCartIdentityHeaders()
  @ApiOperation({ summary: 'Retrieve the cart of the authenticated user' })
  @ApiOkResponse({ type: CartItemsResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  getMyCart(@Req() req: RequestWithProfile) {
    return this.carts.getMyCart(req.user!.uid, req.profileId, req.user!.role);
  }

  @Delete('me')
  @ApiCartIdentityHeaders()
  @ApiOperation({ summary: "Empty the authenticated user's cart" })
  @ApiOkResponse({ type: CartItemsResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  clearMyCart(@Req() req: RequestWithProfile) {
    return this.carts.clearMyCart(req.user!.uid, req.profileId, req.user!.role);
  }

  @Post('me/items')
  @ApiCartIdentityHeaders()
  @ApiOperation({ summary: "Add an item to the authenticated user's cart" })
  @ApiBody({ type: AddCartItemRequestDto })
  @ApiCreatedResponse({ type: CartItemsResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  addItemToMyCart(@Req() req: RequestWithProfile, @Body() body: AddCartItemRequestDto) {
    return this.carts.addItemToMyCart(req.user!.uid, req.profileId, req.user!.role, body);
  }

  @Put('me/items/:product_id')
  @ApiCartIdentityHeaders()
  @ApiOperation({
    summary: "Update the quantity of an item in the authenticated user's cart",
  })
  @ApiParam({ name: 'product_id', type: String })
  @ApiBody({ type: UpdateCartItemRequestDto })
  @ApiOkResponse({ type: CartItemsResponseDto })
  @ApiNotFoundResponse({ description: 'Item not found in cart', type: ErrorResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  updateItemInMyCart(
    @Req() req: RequestWithProfile,
    @Param('product_id') product_id: string,
    @Body() body: UpdateCartItemRequestDto,
  ) {
    return this.carts.updateItemInMyCart(
      req.user!.uid,
      req.profileId,
      req.user!.role,
      product_id,
      body,
    );
  }

  @Delete('me/items/:product_id')
  @ApiCartIdentityHeaders()
  @ApiOperation({ summary: "Remove an item from the authenticated user's cart" })
  @ApiParam({ name: 'product_id', type: String })
  @ApiOkResponse({ type: CartItemsResponseDto })
  @ApiNotFoundResponse({ description: 'Item not found in cart', type: ErrorResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  removeItemFromMyCart(@Req() req: RequestWithProfile, @Param('product_id') product_id: string) {
    return this.carts.removeItemFromMyCart(
      req.user!.uid,
      req.profileId,
      req.user!.role,
      product_id,
    );
  }
}
