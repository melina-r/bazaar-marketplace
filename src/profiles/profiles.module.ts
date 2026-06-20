import { Module } from '@nestjs/common';
import { UpstreamModule } from '../common/upstream/upstream.module';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
import { ProfileIdentityCache } from './profile-identity.cache';
import { ProfilesClient } from './profiles.client';
import { ProfilesController } from './profiles.controller';
import { ProfileResolverGuard } from './profile-resolver.guard';

@Module({
  imports: [
    UpstreamModule,
    CacheModule.registerAsync({
      useFactory: (config: ConfigService) => ({
        max: config.get<number>('PROFILE_CACHE_MAX', 500),
        ttl: config.get<number>('PROFILE_CACHE_TTL_MS', 3_600_000),
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [ProfilesController],
  providers: [ProfilesClient, ProfileResolverGuard, ProfileIdentityCache],
  exports: [CacheModule, ProfilesClient, ProfileResolverGuard, ProfileIdentityCache],
})
export class ProfilesModule {}
