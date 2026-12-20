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
import type { AuthenticatedRequest } from '../auth/authenticated-request';
import { ApiCartIdentityHeaders } from '../auth/cart-identity-headers.swagger';
import { ROLE } from '../auth/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ProfileResolverGuard } from '../profiles/profile-resolver.guard';
import {
  AddWishlistItemRequestDto,
  WishlistItemsEnrichedResponseDto,
  WishlistItemsResponseDto,
} from './dto';
import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { WishlistsClient } from './wishlists.client';

type WishlistsRequest = AuthenticatedRequest & { profileId: number };

@ApiTags('Wishlists')
@ApiBearerAuth('firebase')
@Controller('api/wishlists')
@UseGuards(FirebaseAuthGuard, RolesGuard, ProfileResolverGuard)
@Roles(ROLE.CUSTOMER, ROLE.ADMIN)
@ApiForbiddenResponse({
  description: 'Solo usuarios con rol customer o admin pueden operar la lista de deseos.',
})
@ApiUnauthorizedResponse({ description: 'User profile not found or blocked' })
export class WishlistsController {
  constructor(private readonly wishlists: WishlistsClient) {}

  @Get('me')
  @ApiCartIdentityHeaders()
  @ApiOperation({ summary: 'Retrieve the wishlist of the authenticated user' })
  @ApiOkResponse({ type: WishlistItemsResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  getMyWishlist(@Req() req: WishlistsRequest) {
    return this.wishlists.getMyWishlist(req.user.uid, req.profileId, req.user.role);
  }

  @Get('me/items')
  @ApiCartIdentityHeaders()
  @ApiOperation({
    summary: "Retrieve the items's details in the wishlist of the authenticated user",
  })
  @ApiOkResponse({ type: WishlistItemsEnrichedResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  getMyWishlistItems(@Req() req: WishlistsRequest) {
    return this.wishlists.getMyWishlistItems(req.user.uid, req.profileId, req.user.role);
  }

  @Post('me/items')
  @ApiCartIdentityHeaders()
  @ApiOperation({ summary: "Add an item to the authenticated user's wishlist" })
  @ApiBody({ type: AddWishlistItemRequestDto })
  @ApiCreatedResponse({ type: WishlistItemsResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  addItemToMyWishlist(@Req() req: WishlistsRequest, @Body() body: AddWishlistItemRequestDto) {
    return this.wishlists.addItemToWishlist(
      req.user.uid,
      body.productId,
      req.profileId,
      req.user.role,
    );
  }

  @Delete('me/items/:product_id')
  @ApiCartIdentityHeaders()
  @ApiOperation({ summary: "Remove an item from the authenticated user's wishlist" })
  @ApiParam({ name: 'product_id', type: String })
  @ApiOkResponse({ type: WishlistItemsResponseDto })
  @ApiNotFoundResponse({ description: 'Item not found in wishlist', type: ErrorResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  removeItemFromMyWishlist(@Req() req: WishlistsRequest, @Param('product_id') product_id: string) {
    return this.wishlists.removeItemFromWishlist(
      req.user.uid,
      product_id,
      req.profileId,
      req.user.role,
    );
  }
}
