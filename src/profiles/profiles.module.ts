import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { GcpModule } from '../gcp/gcp.module';
import { ProfilesClient } from './profiles.client';
import { ProfilesController } from './profiles.controller';

@Module({
  imports: [HttpModule, GcpModule],
  controllers: [ProfilesController],
  providers: [ProfilesClient],
})
export class ProfilesModule {}
