import { Module } from '@nestjs/common';

import { UpdateBulkMemoryController } from './updateBulkMemory.controller';
import { UpdateBulkMemoryService } from './updateBulkMemory.service';

import { UpdateMemoryModule } from '../updateMemory/updateMemory.module';

import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';

@Module({
  imports: [UpdateMemoryModule],
  controllers: [UpdateBulkMemoryController],
  providers: [
    UpdateBulkMemoryService,
    {
      provide: ITransactionManagerSymbol,
      useClass: TransactionManagerService,
    },
  ],
})
export class UpdateBulkMemoryModule {}
