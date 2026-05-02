import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { GcpModule } from '../../gcp/gcp.module';
import { UpstreamHttpFactory } from './upstream-http.service';

@Module({
  imports: [HttpModule.register({ timeout: 10_000, maxRedirects: 0 }), GcpModule],
  providers: [UpstreamHttpFactory],
  exports: [UpstreamHttpFactory],
})
export class UpstreamModule {}
