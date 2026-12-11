import { Module } from '@nestjs/common';

import { CreateChallengeController } from './createChallenge.controller';
import { CreateChallengeService } from './createChallenge.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [CreateChallengeController],
  providers: [
    CreateChallengeService,
    {
      provide: ITransactionManagerSymbol,
      useClass: TransactionManagerService,
    },
  ],
})
export class CreateChallengeModule {}
