import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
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
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import {
  CreateSellerReviewRequestDto,
  SellerReviewsByOrderResponseDto,
  SingleSellerReviewResponseDto,
} from './dto';
import { ReviewsClient } from './reviews.client';

@ApiTags('Seller Reviews')
@ApiBearerAuth('firebase')
@Controller('api/seller-reviews')
@UseGuards(FirebaseAuthGuard, RolesGuard, ProfileResolverGuard)
@Roles(ROLE.CUSTOMER, ROLE.ADMIN)
@ApiForbiddenResponse({
  description: 'Solo usuarios con rol customer o admin pueden crear reviews de vendedores.',
})
@ApiUnauthorizedResponse({ description: 'User profile not found or blocked' })
export class CustomerSellerReviewsController {
  constructor(private readonly reviews: ReviewsClient) {}

  @Post()
  @ApiCartIdentityHeaders()
  @ApiOperation({ summary: 'Create a new seller review for a delivered order' })
  @ApiBody({ type: CreateSellerReviewRequestDto })
  @ApiCreatedResponse({ type: SingleSellerReviewResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  createSellerReview(@Req() req: RequestWithProfile, @Body() body: CreateSellerReviewRequestDto) {
    return this.reviews.createSellerReview(req.user.uid, req.profileId, req.user.role, body);
  }

  @Get('by-order/:order_id')
  @ApiCartIdentityHeaders()
  @ApiOperation({ summary: "List the current buyer's seller reviews for an order" })
  @ApiParam({ name: 'order_id', type: String })
  @ApiOkResponse({ type: SellerReviewsByOrderResponseDto })
  listMySellerReviewsForOrder(
    @Req() req: RequestWithProfile,
    @Param('order_id') orderId: string,
  ) {
    return this.reviews.listMySellerReviewsForOrder(
      req.user.uid,
      req.profileId,
      req.user.role,
      orderId,
    );
  }
}
