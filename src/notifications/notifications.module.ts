import { Module } from '@nestjs/common';
import { UpstreamModule } from '../common/upstream/upstream.module';
import { ProfilesModule } from '../profiles/profiles.module';
import { DevicesController } from './devices.controller';
import { NotificationsClient } from './notifications.client';

@Module({
  imports: [UpstreamModule, ProfilesModule],
  controllers: [DevicesController],
  providers: [NotificationsClient],
})
export class NotificationsModule {}
