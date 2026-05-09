import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import {
  attachResponseContentLength,
  buildGcpHttpAccessEntry,
  shouldUseStructuredLogging,
  writeStructuredAccessLog,
} from '../logging/gcp-access-log';

const BODY_LOG_MAX = 2048;

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');
  private readonly logBody: boolean;
  private readonly structured: boolean;
  private readonly projectId: string | undefined;

  constructor(config: ConfigService) {
    this.logBody = config.get<string>('LOG_BODY') === 'true';
    this.structured = shouldUseStructuredLogging(config);
    this.projectId =
      config.get<string>('GOOGLE_CLOUD_PROJECT') ??
      config.get<string>('GCLOUD_PROJECT') ??
      undefined;
  }

  use(req: Request, res: Response, next: NextFunction): void {
    const requestId = req.get('x-request-id')?.trim() || randomUUID();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    const start = Date.now();
    res.on('finish', () => {
      const durationMs = Date.now() - start;
      const statusCode = res.statusCode;

      if (this.structured) {
        const accessLogEntry = buildGcpHttpAccessEntry({
          incomingExpressRequest: req,
          responseStatusCode: statusCode,
          elapsedMilliseconds: durationMs,
          correlationRequestId: requestId,
          googleCloudProjectId: this.projectId,
        });
        attachResponseContentLength(accessLogEntry, res);
        if (this.logBody && req.body !== undefined) {
          try {
            const serializedRequestBody = JSON.stringify(req.body);
            accessLogEntry.requestBodySample =
              serializedRequestBody.length > BODY_LOG_MAX
                ? `${serializedRequestBody.slice(0, BODY_LOG_MAX)}…`
                : serializedRequestBody;
          } catch {
            accessLogEntry.requestBodySample = '[unserializable]';
          }
        }
        writeStructuredAccessLog(accessLogEntry);
        return;
      }

      const line = `${req.method} ${req.originalUrl} ${statusCode} ${durationMs}ms`;
      if (statusCode >= 500) this.logger.error(line);
      else if (statusCode >= 400) this.logger.warn(line);
      else this.logger.log(line);
    });

    if (this.logBody && req.body !== undefined && !this.structured) {
      this.logger.debug(`Body ${req.method} ${req.originalUrl}: ${JSON.stringify(req.body)}`);
    }
    next();
  }
}
