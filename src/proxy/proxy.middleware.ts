import { Injectable, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response, NextFunction } from 'express';
import { createProxyMiddleware, RequestHandler } from 'http-proxy-middleware';
import { GcpIdTokenService } from '../gcp/gcp-id-token.service';

@Injectable()
export class ProxyMiddleware implements NestMiddleware {
  private readonly proxy: RequestHandler;

  constructor(
    config: ConfigService,
    private readonly gcpIdToken: GcpIdTokenService,
  ) {
    const target = config.getOrThrow<string>('UPSTREAM_URL');
    this.proxy = createProxyMiddleware({
      target,
      changeOrigin: true,
      pathRewrite: { '^/api': '' },
      xfwd: true,
    });
  }

  async use(req: Request, res: Response, next: NextFunction): Promise<void> {
    const path = req.originalUrl.split('?')[0] ?? req.originalUrl;
    if (!path.startsWith('/api')) {
      next();
      return;
    }
    if (this.isHandledByGateway(path)) {
      next();
      return;
    }
    req.headers.authorization = await this.gcpIdToken.getAuthorizationHeader();
    void this.proxy(req, res, next);
  }

  /** Rutas resueltas por Nest (auth + proxy HTTP al perfil); no pasan por el proxy genérico. */
  private isHandledByGateway(path: string): boolean {
    const prefixes = ['/api/v1/profile', '/api/user-profiles'];
    return prefixes.some((p) => path === p || path.startsWith(`${p}/`));
  }
}
