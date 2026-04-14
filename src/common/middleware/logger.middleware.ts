import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');
  private readonly logBody: boolean;

  constructor(config: ConfigService) {
    this.logBody = config.get<string>('LOG_BODY') === 'true';
  }
  use(req: Request, res: Response, next: NextFunction) {
    const start = Date.now();
    res.on('finish', () => {
      const ms = Date.now() - start;
      const status = res.statusCode;
      const line = `${req.method} ${req.originalUrl} ${status} ${ms}ms`;
      if (status >= 500) this.logger.error(line);
      else if (status >= 400) this.logger.warn(line);
      else this.logger.log(line);
    });
    if (this.logBody && req.body !== undefined) {
      this.logger.debug(`Body ${req.method} ${req.originalUrl}: ${JSON.stringify(req.body)}`);
    }
    next();
  }
}
