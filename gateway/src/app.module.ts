import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CartsModule } from './carts/carts.module';
import { LoggerMiddleware } from './common/middleware/logger.middleware';
import { StripeIpMiddleware } from './common/middleware/stripe-ip.middleware';
import { GcpModule } from './gcp/gcp.module';
import { HealthModule } from './health/health.module';
import { PaymentsModule } from './payments/payment-events.module';
import { OrdersModule } from './orders/orders.module';
import { ProfilesModule } from './profiles/profiles.module';
import { ProductsModule } from './products/products.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ReviewsModule } from './reviews/reviews.module';
import { WishlistsModule } from './wishlists/wishlists.module';

@Module({
  imports: [
    AdminModule,
    AuthModule,
    CartsModule,
    WishlistsModule,
    GcpModule,
    HealthModule,
    NotificationsModule,
    PaymentsModule,
    OrdersModule,
    ProfilesModule,
    ProductsModule,
    ReviewsModule,
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => [
        {
          ttl: config.get<number>('THROTTLE_TTL_MS', 60_000),
          limit: config.get<number>('THROTTLE_LIMIT', 100),
        },
      ],
      inject: [ConfigService],
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    LoggerMiddleware,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
    consumer
      .apply(StripeIpMiddleware)
      .forRoutes({ path: 'api/payments/events', method: RequestMethod.POST });
  }
}
