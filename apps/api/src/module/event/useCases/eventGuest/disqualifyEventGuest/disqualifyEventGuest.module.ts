import { Module } from '@nestjs/common';

import { DisqualifyEventGuestController } from './disqualifyEventGuest.controller';
import { DisqualifyEventGuestService } from './disqualifyEventGuest.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { TransactionManagerService } from '@/shared/core/infra/prisma/transactionManager/transactionManager.service';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [DisqualifyEventGuestController],
  providers: [
    DisqualifyEventGuestService,
    {
      provide: ITransactionManagerSymbol,
      useClass: TransactionManagerService,
    },
  ],
})
export class DisqualifyEventGuestModule {}
