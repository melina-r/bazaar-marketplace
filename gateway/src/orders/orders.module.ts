import { Module } from '@nestjs/common';
import { UpstreamModule } from '../common/upstream/upstream.module';
import { ProfilesModule } from '../profiles/profiles.module';
import { OrdersClient } from './orders.client';
import { OrdersController } from './orders.controller';
import { FulfillmentsController } from './fulfillments.controller';
import { PublicSellerTransactionsController } from './public-seller-transactions.controller';

@Module({
  imports: [UpstreamModule, ProfilesModule],
  controllers: [OrdersController, FulfillmentsController, PublicSellerTransactionsController],
  providers: [OrdersClient],
  exports: [OrdersClient],
})
export class OrdersModule {}
