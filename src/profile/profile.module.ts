import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { GcpModule } from '../gcp/gcp.module';
import { ProfileController } from './profile.controller';
import { ProfileHttpClient } from './profile-http.client';
import { PROFILE_CLIENT } from './profile-client.interface';

@Module({
  imports: [HttpModule, GcpModule],
  controllers: [ProfileController],
  providers: [ProfileHttpClient, { provide: PROFILE_CLIENT, useExisting: ProfileHttpClient }],
})
export class ProfileModule {}
