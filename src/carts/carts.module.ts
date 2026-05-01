import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { GcpModule } from '../gcp/gcp.module';
import { CartsClient } from './carts.client';
import { CartsController } from './carts.controller';

@Module({
  imports: [HttpModule, GcpModule],
  controllers: [CartsController],
  providers: [CartsClient],
})
export class CartsModule {}
