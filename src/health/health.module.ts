import { Module } from '@nestjs/common';
import { UpstreamModule } from '../common/upstream/upstream.module';
import { UpstreamHealthController } from './upstream-health.controller';
import { UpstreamHealthService } from './upstream-health.service';

@Module({
  imports: [UpstreamModule],
  controllers: [UpstreamHealthController],
  providers: [UpstreamHealthService],
})
export class HealthModule {}
