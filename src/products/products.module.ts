import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { GcpModule } from '../gcp/gcp.module';
import { ProfilesModule } from '../profiles/profiles.module';
import { ProductsClient } from './products.client';
import { PublicProductsController } from './public-products.controller';
import { SellerProductsController } from './seller-products.controller';

@Module({
  imports: [HttpModule, GcpModule, ProfilesModule],
  controllers: [PublicProductsController, SellerProductsController],
  providers: [ProductsClient],
})
export class ProductsModule {}
