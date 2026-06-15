import { Module } from '@nestjs/common';

import { VerifyMagicLinkController } from './verifyMagicLink.controller';
import { VerifyMagicLinkService } from './verifyMagicLink.service';

import { MagicLinkRepository } from '@/module/auth/repositories/implementations/magicLink.repository';
import { IMagicLinkRepositorySymbol } from '@/module/auth/repositories/magicLink.repository.interface';
import { UserRepository } from '@/module/user/repositories/implementations/user.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import { NestJwtModule } from '@/shared/services/jwt/implementations/nest-jwt/nestJwt.module';
import { NestJwtService } from '@/shared/services/jwt/implementations/nest-jwt/nestJwt.service';
import { IJwtServiceSymbol } from '@/shared/services/jwt/jwt.interface';

@Module({
  imports: [NestJwtModule],
  controllers: [VerifyMagicLinkController],
  providers: [
    VerifyMagicLinkService,
    {
      provide: IMagicLinkRepositorySymbol,
      useClass: MagicLinkRepository,
    },
    {
      provide: IUserRepositorySymbol,
      useClass: UserRepository,
    },
    {
      provide: IJwtServiceSymbol,
      useClass: NestJwtService,
    },
  ],
})
export class VerifyMagicLinkModule {}
