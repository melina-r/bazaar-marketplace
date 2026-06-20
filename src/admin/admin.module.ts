import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import { ProductsModule } from '../products/products.module';
import { ProfilesModule } from '../profiles/profiles.module';
import { AdminController } from './admin.controller';
import { AdminOrdersController } from './admin-orders.controller';
import { AdminProductsController } from './admin-products.controller';
import { AdminProductsInternalController } from './admin-products-internal.controller';
import { AdminProfilesController } from './admin-profiles.controller';

@Module({
  imports: [ProductsModule, OrdersModule, ProfilesModule],
  controllers: [
    AdminController,
    AdminProductsController,
    AdminProductsInternalController,
    AdminOrdersController,
    AdminProfilesController,
  ],
})
export class AdminModule {}
