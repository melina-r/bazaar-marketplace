import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
import { GcpModule } from '../gcp/gcp.module';
import { ProfilesClient } from './profiles.client';
import { ProfilesController } from './profiles.controller';
import { ProfileResolverGuard } from './profile-resolver.guard';

@Module({
  imports: [
    HttpModule,
    GcpModule,
    CacheModule.registerAsync({
      useFactory: (config: ConfigService) => ({
        max: config.get<number>('PROFILE_CACHE_MAX', 500),
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [ProfilesController],
  providers: [ProfilesClient, ProfileResolverGuard],
  exports: [ProfileResolverGuard],
})
export class ProfilesModule {}
