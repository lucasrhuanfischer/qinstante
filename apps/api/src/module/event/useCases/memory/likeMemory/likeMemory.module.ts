import { Module } from '@nestjs/common';

import { LikeMemoryController } from './likeMemory.controller';
import { LikeMemoryService } from './likeMemory.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [LikeMemoryController],
  providers: [
    LikeMemoryService,
    {
      provide: ITransactionManagerSymbol,
      useClass: TransactionManagerService,
    },
  ],
})
export class LikeMemoryModule {}
