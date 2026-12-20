import { Module } from '@nestjs/common';
import { UpstreamModule } from '../common/upstream/upstream.module';
import { ProfilesModule } from '../profiles/profiles.module';
import { CustomerReviewsController } from './customer-reviews.controller';
import { CustomerSellerReviewsController } from './customer-seller-reviews.controller';
import { PublicReviewsController } from './public-reviews.controller';
import { PublicSellerReviewsController } from './public-seller-reviews.controller';
import { ReviewsClient } from './reviews.client';

@Module({
  imports: [UpstreamModule, ProfilesModule],
  controllers: [
    CustomerReviewsController,
    PublicReviewsController,
    CustomerSellerReviewsController,
    PublicSellerReviewsController,
  ],
  providers: [ReviewsClient],
})
export class ReviewsModule {}
