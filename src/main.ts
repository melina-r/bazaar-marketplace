import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './http-exception/http-exception.filter';
import { setupOpenApi } from './openapi-setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const host = process.env.HOST ?? '0.0.0.0';
  const port = Number.parseInt(process.env.PORT ?? '8080', 10);
  app.useGlobalFilters(new HttpExceptionFilter());
  setupOpenApi(app);
  await app.listen(port, host);
}
bootstrap();
