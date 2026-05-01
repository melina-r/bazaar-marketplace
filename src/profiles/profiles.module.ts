import { Module } from '@nestjs/common';
import { UpstreamModule } from '../common/upstream/upstream.module';
import { ProfilesClient } from './profiles.client';
import { ProfilesController } from './profiles.controller';

@Module({
  imports: [UpstreamModule],
  controllers: [ProfilesController],
  providers: [ProfilesClient],
})
export class ProfilesModule {}
