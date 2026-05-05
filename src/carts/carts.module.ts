import { Module } from '@nestjs/common';
import { UpstreamModule } from '../common/upstream/upstream.module';
import { ProfilesModule } from '../profiles/profiles.module';
import { CartsClient } from './carts.client';
import { CartsController } from './carts.controller';

@Module({
  imports: [UpstreamModule, ProfilesModule],
  controllers: [CartsController],
  providers: [CartsClient],
})
export class CartsModule {}
