import { Module } from '@nestjs/common';
import { UpstreamModule } from '../common/upstream/upstream.module';
import { CartsClient } from './carts.client';
import { CartsController } from './carts.controller';

@Module({
  imports: [UpstreamModule],
  controllers: [CartsController],
  providers: [CartsClient],
})
export class CartsModule {}
