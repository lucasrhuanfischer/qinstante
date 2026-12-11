import { Module } from '@nestjs/common';

import { UpdateChallengeController } from './updateChallenge.controller';
import { UpdateChallengeService } from './updateChallenge.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [UpdateChallengeController],
  providers: [
    UpdateChallengeService,
    {
      provide: ITransactionManagerSymbol,
      useClass: TransactionManagerService,
    },
  ],
})
export class UpdateChallengeModule {}
