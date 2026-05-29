import { Module } from '@nestjs/common';
import { UpstreamModule } from '../common/upstream/upstream.module';
import { PaymentsClient } from './payment-events.client';
import { PaymentsController } from './payment-events.controller';

@Module({
  imports: [UpstreamModule],
  controllers: [PaymentsController],
  providers: [PaymentsClient],
})
export class PaymentsModule {}
