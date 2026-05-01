import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { GcpModule } from '../../gcp/gcp.module';
import { UpstreamHttpFactory } from './upstream-http.service';

@Module({
  imports: [HttpModule, GcpModule],
  providers: [UpstreamHttpFactory],
  exports: [UpstreamHttpFactory],
})
export class UpstreamModule {}
