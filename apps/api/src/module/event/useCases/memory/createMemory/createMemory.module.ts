import { Module } from '@nestjs/common';

import { CreateMemoryController } from './createMemory.controller';
import { CreateMemoryService } from './createMemory.service';

import { IChallengeRepositorySymbol } from '@/module/event/repositories/challenge.repository.interface';
import { ChallengeRepository } from '@/module/event/repositories/implementations/challenge.repository';
import { MemoryRepository } from '@/module/event/repositories/implementations/memory.repository';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { AddFileModule } from '@/module/shared/domain/file/services/addFile/addFile.module';
import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';

@Module({
  imports: [AddFileModule],
  controllers: [CreateMemoryController],
  providers: [
    CreateMemoryService,
    {
      provide: IMemoryRepositorySymbol,
      useClass: MemoryRepository,
    },
    {
      provide: IChallengeRepositorySymbol,
      useClass: ChallengeRepository,
    },
    {
      provide: ITransactionManagerSymbol,
      useClass: TransactionManagerService,
    },
  ],
})
export class CreateMemoryModule {}
