import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter<T> implements ExceptionFilter {
  catch(exception: T, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    response.setHeader('content-type', 'application/problem+json');

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      const title = this.getExceptionTitle(exception);
      const detail = this.getExceptionDetail(exceptionResponse, exception);

      response.status(exception.getStatus()).json({
        type: 'about:blank',
        title,
        status,
        detail,
        instance: ctx.getRequest<Request>().url,
      });
    } else {
      response.status(500).json({
        type: 'about:blank',
        title: 'Internal Server Error',
        status: 500,
        detail: 'Internal Server Error',
        instance: ctx.getRequest<Request>().url,
      });
    }
  }

  private getExceptionTitle(exception: HttpException): string {
    const status = exception.getStatus();
    const response = exception.getResponse();

    if (typeof response === 'object' && response !== null && 'error' in response) {
      return (response as { error: string }).error;
    }

    const defaultTitles: Record<number, string> = {
      400: 'Bad Request',
      401: 'Unauthorized',
      403: 'Forbidden',
      404: 'Not Found',
      429: 'Too Many Requests',
      500: 'Internal Server Error',
    };

    return defaultTitles[status] || 'Internal Server Error';
  }

  private getExceptionDetail(response: string | object, exception: HttpException): string {
    if (typeof response === 'string') return response;
    const msg = (response as { message?: string | string[] }).message;
    if (Array.isArray(msg)) return msg.filter((m): m is string => typeof m === 'string').join(', ');
    if (typeof msg === 'string') return msg;
    const detail = (response as { detail?: string }).detail;
    if (typeof detail === 'string') return detail;
    return exception.message;
  }
}
