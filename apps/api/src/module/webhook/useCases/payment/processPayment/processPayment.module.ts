import { Module } from '@nestjs/common';

import { ProcessPaymentController } from './processPayment.controller';
import { ProcessPaymentService } from './processPayment.service';

import { PlanRepository } from '@/module/billing/repositories/implementations/plan.repository';
import { IPlanRepositorySymbol } from '@/module/billing/repositories/plan.repository.interface';
import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [ProcessPaymentController],
  providers: [
    ProcessPaymentService,
    {
      provide: IPlanRepositorySymbol,
      useClass: PlanRepository,
    },
    {
      provide: ITransactionManagerSymbol,
      useClass: TransactionManagerService,
    },
  ],
})
export class ProcessPaymentModule {}
