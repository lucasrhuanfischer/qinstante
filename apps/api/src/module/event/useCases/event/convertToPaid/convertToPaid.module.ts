import { Module } from '@nestjs/common';

import { ConvertToPaidController } from './convertToPaid.controller';
import { ConvertToPaidService } from './convertToPaid.service';

import { PlanRepository } from '@/module/billing/repositories/implementations/plan.repository';
import { IPlanRepositorySymbol } from '@/module/billing/repositories/plan.repository.interface';
import { CreatePaymentModule } from '@/module/billing/useCases/payment/createPayment/createPayment.module';
import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';

@Module({
  imports: [EventRepositoryFactory, CreatePaymentModule],
  controllers: [ConvertToPaidController],
  providers: [
    ConvertToPaidService,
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
export class ConvertToPaidModule {}
