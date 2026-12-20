import { Module } from '@nestjs/common';
import { GcpIdTokenService } from './gcp-id-token.service';

@Module({
  providers: [GcpIdTokenService],
  exports: [GcpIdTokenService],
})
export class GcpModule {}
