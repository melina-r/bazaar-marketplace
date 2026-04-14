import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getGatewayInfo() {
    return {
      service: 'bazaar-gateway',
      role: 'api-gateway',
      proxyPrefix: '/api',
      openApi: '/docs',
    };
  }

  getHealth() {
    return { status: 'ok' as const };
  }
}
