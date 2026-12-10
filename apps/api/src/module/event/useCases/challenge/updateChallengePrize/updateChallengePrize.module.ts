import { Module } from '@nestjs/common';

import { UpdateChallengePrizeController } from './updateChallengePrize.controller';
import { UpdateChallengePrizeService } from './updateChallengePrize.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [UpdateChallengePrizeController],
  providers: [
    UpdateChallengePrizeService,
    {
      provide: ITransactionManagerSymbol,
      useClass: TransactionManagerService,
    },
  ],
})
export class UpdateChallengePrizeModule {}
