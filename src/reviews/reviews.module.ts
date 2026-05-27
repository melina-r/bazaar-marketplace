import { Module } from '@nestjs/common';
import { UpstreamModule } from '../common/upstream/upstream.module';
import { ProfilesModule } from '../profiles/profiles.module';
import { CustomerReviewsController } from './customer-reviews.controller';
import { PublicReviewsController } from './public-reviews.controller';
import { ReviewsClient } from './reviews.client';

@Module({
  imports: [UpstreamModule, ProfilesModule],
  controllers: [CustomerReviewsController, PublicReviewsController],
  providers: [ReviewsClient],
})
export class ReviewsModule {}
