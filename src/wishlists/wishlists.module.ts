import { Module } from '@nestjs/common';
import { UpstreamModule } from '../common/upstream/upstream.module';
import { ProfilesModule } from '../profiles/profiles.module';
import { WishlistsController } from './wishlists.controller';
import { WishlistsClient } from './wishlists.client';

@Module({
  imports: [UpstreamModule, ProfilesModule],
  controllers: [WishlistsController],
  providers: [WishlistsClient],
})
export class WishlistsModule {}
