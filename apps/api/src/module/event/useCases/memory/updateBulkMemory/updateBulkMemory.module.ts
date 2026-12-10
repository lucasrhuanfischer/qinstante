import { Module } from '@nestjs/common';

import { UpdateBulkMemoryController } from './updateBulkMemory.controller';
import { UpdateBulkMemoryService } from './updateBulkMemory.service';

import { UpdateMemoryModule } from '../updateMemory/updateMemory.module';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { MemoryRepository } from '@/module/event/repositories/implementations/memory.repository';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';

@Module({
  imports: [UpdateMemoryModule, EventRepositoryFactory],
  controllers: [UpdateBulkMemoryController],
  providers: [
    UpdateBulkMemoryService,
    {
      provide: IMemoryRepositorySymbol,
      useClass: MemoryRepository,
    },
    {
      provide: ITransactionManagerSymbol,
      useClass: TransactionManagerService,
    },
  ],
})
export class UpdateBulkMemoryModule {}
