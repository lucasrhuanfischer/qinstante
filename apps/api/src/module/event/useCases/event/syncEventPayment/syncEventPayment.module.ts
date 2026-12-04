import { Module } from '@nestjs/common';

import { SyncEventPaymentController } from './syncEventPayment.controller';
import { SyncEventPaymentService } from './syncEventPayment.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [SyncEventPaymentController],
  providers: [
    SyncEventPaymentService,
    {
      provide: ITransactionManagerSymbol,
      useClass: TransactionManagerService,
    },
  ],
})
export class SyncEventPaymentModule {}
