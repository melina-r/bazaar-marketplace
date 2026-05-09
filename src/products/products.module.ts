import { UpstreamModule } from '../common/upstream/upstream.module';
import { Module } from '@nestjs/common';
import { ProfilesModule } from '../profiles/profiles.module';
import { ProductsClient } from './products.client';
import { PublicProductsController } from './public-products.controller';
import { SellerProductsController } from './seller-products.controller';

@Module({
  imports: [UpstreamModule, ProfilesModule],
  controllers: [SellerProductsController, PublicProductsController],
  providers: [ProductsClient],
  exports: [ProductsClient],
})
export class ProductsModule {}
