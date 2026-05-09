import { Module } from '@nestjs/common';
import { ProfilesModule } from '../profiles/profiles.module';
import { ProductsModule } from '../products/products.module';
import { AdminController } from './admin.controller';
import { AdminProductsController } from './admin-products.controller';

@Module({
  imports: [ProductsModule, ProfilesModule],
  controllers: [AdminController, AdminProductsController],
})
export class AdminModule {}
