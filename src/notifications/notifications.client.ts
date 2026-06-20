import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import { BAZAAR_NOTIFICATIONS_UPSTREAM } from './notifications.openapi';
import type { RegisterDeviceTokenRequestDto } from './dto';

@Injectable()
export class NotificationsClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('NOTIFICATIONS_UPSTREAM_URL', 'NOTIFICATIONS_AUDIENCE');
  }

  registerDevice(profileId: number, body: RegisterDeviceTokenRequestDto): Promise<void> {
    return this.upstream.post<void>(
      BAZAAR_NOTIFICATIONS_UPSTREAM.registerDevice.path,
      body,
      { 'X-Profile-ID': String(profileId) },
    );
  }

  unregisterDevice(profileId: number, pushToken: string): Promise<void> {
    const path = this.upstream.buildPath(BAZAAR_NOTIFICATIONS_UPSTREAM.unregisterDevice.path, {
      push_token: pushToken,
    });
    return this.upstream.delete<void>(path, { 'X-Profile-ID': String(profileId) });
  }
}
