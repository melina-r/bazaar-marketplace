import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import { ProductsModule } from '../products/products.module';
import { AdminController } from './admin.controller';
import { AdminOrdersController } from './admin-orders.controller';
import { AdminProductsController } from './admin-products.controller';
import { AdminProductsInternalController } from './admin-products-internal.controller';

@Module({
  imports: [ProductsModule, OrdersModule],
  controllers: [
    AdminController,
    AdminProductsController,
    AdminProductsInternalController,
    AdminOrdersController,
  ],
})
export class AdminModule {}
