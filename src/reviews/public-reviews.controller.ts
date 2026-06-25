import { Controller, DefaultValuePipe, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  ListProductReviewsResponseDto,
  ProductReviewRatingResponseDto,
  ReviewSummaryResponseDto,
} from './dto';
import { ReviewsClient } from './reviews.client';

@ApiTags('Product Reviews')
@Controller('api/product-reviews')
export class PublicReviewsController {
  constructor(private readonly reviews: ReviewsClient) {}

  @Get(':product_id/rating')
  @ApiOperation({ summary: 'Get rating (average score and total reviews) for a product' })
  @ApiParam({ name: 'product_id', type: String })
  @ApiOkResponse({ type: ProductReviewRatingResponseDto })
  getProductReviewRating(@Param('product_id') product_id: string) {
    return this.reviews.getProductReviewRating(product_id);
  }

  @Get(':product_id/summary')
  @ApiOperation({ summary: 'Get the AI-generated summary of a product reviews' })
  @ApiParam({ name: 'product_id', type: String })
  @ApiOkResponse({ type: ReviewSummaryResponseDto })
  getProductReviewSummary(@Param('product_id') product_id: string) {
    return this.reviews.getProductReviewSummary(product_id);
  }

  @Get(':product_id')
  @ApiOperation({ summary: 'List reviews for a product (newest first, paginated)' })
  @ApiParam({ name: 'product_id', type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiOkResponse({ type: ListProductReviewsResponseDto })
  listProductReviews(
    @Param('product_id') product_id: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('pageSize', new DefaultValuePipe(20), ParseIntPipe) pageSize: number,
  ) {
    return this.reviews.listProductReviews(product_id, { page, pageSize });
  }
}
