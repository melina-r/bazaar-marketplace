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
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { ApiCartIdentityHeaders } from '../auth/cart-identity-headers.swagger';
import { ROLE } from '../auth/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ProfileResolverGuard } from '../profiles/profile-resolver.guard';
import type { RequestWithProfile } from '../profiles/request-with-profile';
import { AddWishlistItemRequestDto, WishlistItemsResponseDto } from './dto';
import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { WishlistsClient } from './wishlists.client';

@ApiTags('Wishlists')
@ApiBearerAuth('firebase')
@Controller('api/wishlists')
@UseGuards(FirebaseAuthGuard, RolesGuard, ProfileResolverGuard)
@Roles(ROLE.CUSTOMER)
@ApiForbiddenResponse({ description: 'Solo usuarios con rol customer pueden operar la lista de deseos.' })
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
  getMyWishlist(@Req() req: RequestWithProfile) {
    return this.wishlists.getMyWishlist(req.user?.uid, req.profileId, req.user?.role);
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
  addItemToMyWishlist(@Req() req: RequestWithProfile, @Body() body: AddWishlistItemRequestDto) {
    return this.wishlists.addItemToWishlist(req.user?.uid, body.productId, req.profileId, req.user?.role);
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
  removeItemFromMyWishlist(@Req() req: RequestWithProfile, @Param('product_id') product_id: string) {
    return this.wishlists.removeItemFromWishlist(req.user?.uid, product_id, req.profileId, req.user?.role);
  }
}
