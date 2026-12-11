import { Module } from '@nestjs/common';

import { IdentifyEventGuestController } from './identifyEventGuest.controller';
import { IdentifyEventGuestService } from './identifyEventGuest.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { NestJwtModule } from '@/shared/services/jwt/implementations/nest-jwt/nestJwt.module';
import { NestJwtService } from '@/shared/services/jwt/implementations/nest-jwt/nestJwt.service';
import { IJwtServiceSymbol } from '@/shared/services/jwt/jwt.interface';

@Module({
  imports: [EventRepositoryFactory, NestJwtModule],
  controllers: [IdentifyEventGuestController],
  providers: [
    IdentifyEventGuestService,
    {
      provide: IJwtServiceSymbol,
      useClass: NestJwtService,
    },
  ],
})
export class IdentifyEventGuestModule {}
