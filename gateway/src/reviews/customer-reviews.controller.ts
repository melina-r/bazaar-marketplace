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
  CreateProductReviewRequestDto,
  ProductReviewsByOrderResponseDto,
  SingleProductReviewResponseDto,
} from './dto';
import { ReviewsClient } from './reviews.client';

@ApiTags('Product Reviews')
@ApiBearerAuth('firebase')
@Controller('api/product-reviews')
@UseGuards(FirebaseAuthGuard, RolesGuard, ProfileResolverGuard)
@Roles(ROLE.CUSTOMER, ROLE.ADMIN)
@ApiForbiddenResponse({
  description: 'Solo usuarios con rol customer o admin pueden crear reviews de productos.',
})
@ApiUnauthorizedResponse({ description: 'User profile not found or blocked' })
export class CustomerReviewsController {
  constructor(private readonly reviews: ReviewsClient) {}

  @Post()
  @ApiCartIdentityHeaders()
  @ApiOperation({ summary: 'Create a new product review for a delivered order' })
  @ApiBody({ type: CreateProductReviewRequestDto })
  @ApiCreatedResponse({ type: SingleProductReviewResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  createProductReview(@Req() req: RequestWithProfile, @Body() body: CreateProductReviewRequestDto) {
    return this.reviews.createProductReview(req.user.uid, req.profileId, req.user.role, body);
  }

  @Get('by-order/:order_id')
  @ApiCartIdentityHeaders()
  @ApiOperation({ summary: "List the current buyer's product reviews for an order" })
  @ApiParam({ name: 'order_id', type: String })
  @ApiOkResponse({ type: ProductReviewsByOrderResponseDto })
  listMyProductReviewsForOrder(
    @Req() req: RequestWithProfile,
    @Param('order_id') orderId: string,
  ) {
    return this.reviews.listMyProductReviewsForOrder(
      req.user.uid,
      req.profileId,
      req.user.role,
      orderId,
    );
  }
}
