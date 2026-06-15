import { Module } from '@nestjs/common';

import { SignUpPasswordlessController } from './signUpPasswordless.controller';
import { SignUpPasswordlessService } from './signUpPasswordless.service';

import { CreateMagicLinkModule } from '@/module/auth/useCases/createMagicLink/createMagicLink.module';
import { UserRepository } from '@/module/user/repositories/implementations/user.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';
import { NestJwtModule } from '@/shared/services/jwt/implementations/nest-jwt/nestJwt.module';
import { NestJwtService } from '@/shared/services/jwt/implementations/nest-jwt/nestJwt.service';
import { IJwtServiceSymbol } from '@/shared/services/jwt/jwt.interface';

@Module({
  imports: [NestJwtModule, CreateMagicLinkModule],
  controllers: [SignUpPasswordlessController],
  providers: [
    SignUpPasswordlessService,
    {
      provide: IUserRepositorySymbol,
      useClass: UserRepository,
    },
    {
      provide: IJwtServiceSymbol,
      useClass: NestJwtService,
    },
    {
      provide: ITransactionManagerSymbol,
      useClass: TransactionManagerService,
    },
  ],
})
export class SignUpPasswordlessModule {}
