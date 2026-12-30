import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ScheduleModule } from '@nestjs/schedule';
import { LoggerModule } from 'nestjs-pino';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AnalyticsApplicationModule } from './module/analytics/useCases/analyticsApplication.module';
import { AuthApplicationModule } from './module/auth/authApplication.module';
import { BillingApplicationModule } from './module/billing/useCases/billingApplication.module';
import { EventApplicationModule } from './module/event/useCases/eventApplication.module';
import { RegisterLogModule } from './module/shared/domain/log/service/registerLog/registerLog.module';
import { ValidateUserAccessModule } from './module/user/domain/user/services/validateUserAccess/validateUserAccess.module';
import { UserApplicationModule } from './module/user/useCases/userApplication.module';
import { WebhookApplicationModule } from './module/webhook/useCases/webhookApplication.module';
import configuration from './shared/config/configuration';
import { DiscordModule } from './shared/core/infra/messageLogger/implementations/discord/discord.module';
import { MessageLoggerModule } from './shared/core/infra/messageLogger/messageLogger.module';
import { TransactionManagerModule } from './shared/core/infra/prisma/transactionManager/transactionManager.module';
import { HttpExceptionFilter } from './shared/exceptions/httpException.filter';
import { PrismaModule } from './shared/infra/database/prisma/prisma.module';
import { CompositeInterceptor } from './shared/interceptors/composite.interceptor';
import { LogRequestInterceptor } from './shared/interceptors/logRequest.interceptor';
import { TransformResponseInterceptor } from './shared/interceptors/transformResponse.interceptor';
import { AlsMiddleware } from './shared/services/als/als.middleware';
import { AlsModule } from './shared/services/als/als.module';
import { NestJwtModule } from './shared/services/jwt/implementations/nest-jwt/nestJwt.module';
import { JwtStrategy } from './shared/strategies/jwt.strategy';
import { JwtEventStrategy } from './shared/strategies/jwtEvent.strategy';
import { JwtRefreshStrategy } from './shared/strategies/jwtRefresh.strategy';

@Module({
  imports: [
    // setup
    /** @note use this module when u already have a sqs env keys */
    // SqsModule,
    PrismaModule,
    ValidateUserAccessModule,
    TransactionManagerModule,
    DiscordModule,
    MessageLoggerModule,
    AlsModule,
    JwtModule,
    NestJwtModule,
    RegisterLogModule,
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({
      cache: true,
      isGlobal: true,
      load: [configuration],
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV !== 'production' ? 'debug' : 'info',
        transport:
          process.env.NODE_ENV !== 'production'
            ? { target: 'pino-pretty', options: { singleLine: true } }
            : undefined,
        customProps: () => ({
          context: 'HTTP',
        }),
        redact: {
          paths: ['req.headers', 'res.headers'],
          remove: true,
        },
        enabled: process.env.NODE_ENV !== 'test',
      },
    }),
    // modules
    UserApplicationModule,
    EventApplicationModule,
    AuthApplicationModule,
    WebhookApplicationModule,
    BillingApplicationModule,
    AnalyticsApplicationModule,
  ],
  controllers: [AppController],
  providers: [
    LogRequestInterceptor,
    TransformResponseInterceptor,
    {
      provide: APP_INTERCEPTOR,
      useClass: CompositeInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },

    AppService,
    JwtStrategy,
    JwtRefreshStrategy,
    JwtEventStrategy,
  ],
})
export class AppModule implements NestModule {
  constructor() {}

  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AlsMiddleware).forRoutes('*');
  }
}
