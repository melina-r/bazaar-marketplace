import { Controller, DefaultValuePipe, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  ListSellerReviewsResponseDto,
  ReviewSummaryResponseDto,
  SellerReviewRatingResponseDto,
} from './dto';
import { ReviewsClient } from './reviews.client';

@ApiTags('Seller Reviews')
@Controller('api/seller-reviews')
export class PublicSellerReviewsController {
  constructor(private readonly reviews: ReviewsClient) {}

  @Get(':seller_id/rating')
  @ApiOperation({ summary: 'Get rating (average score and total reviews) for a seller' })
  @ApiParam({ name: 'seller_id', type: String })
  @ApiOkResponse({ type: SellerReviewRatingResponseDto })
  getSellerReviewRating(@Param('seller_id') seller_id: string) {
    return this.reviews.getSellerReviewRating(seller_id);
  }

  @Get(':seller_id/summary')
  @ApiOperation({ summary: 'Get the AI-generated summary of a seller reviews' })
  @ApiParam({ name: 'seller_id', type: String })
  @ApiOkResponse({ type: ReviewSummaryResponseDto })
  getSellerReviewSummary(@Param('seller_id') seller_id: string) {
    return this.reviews.getSellerReviewSummary(seller_id);
  }

  @Get(':seller_id')
  @ApiOperation({ summary: 'List reviews for a seller (newest first, paginated)' })
  @ApiParam({ name: 'seller_id', type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiOkResponse({ type: ListSellerReviewsResponseDto })
  listSellerReviews(
    @Param('seller_id') seller_id: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('pageSize', new DefaultValuePipe(20), ParseIntPipe) pageSize: number,
  ) {
    return this.reviews.listSellerReviews(seller_id, { page, pageSize });
  }
}
