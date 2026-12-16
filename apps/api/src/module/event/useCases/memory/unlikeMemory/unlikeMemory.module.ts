import { Module } from '@nestjs/common';

import { UnlikeMemoryController } from './unlikeMemory.controller';
import { UnlikeMemoryService } from './unlikeMemory.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [UnlikeMemoryController],
  providers: [
    UnlikeMemoryService,
    {
      provide: ITransactionManagerSymbol,
      useClass: TransactionManagerService,
    },
  ],
})
export class UnlikeMemoryModule {}
