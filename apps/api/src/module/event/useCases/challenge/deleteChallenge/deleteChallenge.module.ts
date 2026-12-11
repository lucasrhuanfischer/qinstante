import { Module } from '@nestjs/common';

import { DeleteChallengeController } from './deleteChallenge.controller';
import { DeleteChallengeService } from './deleteChallenge.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [DeleteChallengeController],
  providers: [
    DeleteChallengeService,
    {
      provide: ITransactionManagerSymbol,
      useClass: TransactionManagerService,
    },
  ],
})
export class DeleteChallengeModule {}
