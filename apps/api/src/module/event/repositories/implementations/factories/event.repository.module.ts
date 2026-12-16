import { Module } from '@nestjs/common';

import { IChallengeRepositorySymbol } from '../../challenge.repository.interface';
import { IEventRepositorySymbol } from '../../event.repository.interface';
import { IEventAccessRepositorySymbol } from '../../eventAccess.repository.interface';
import { IEventConfigRepositorySymbol } from '../../eventConfig.repository.interface';
import { IEventGuestRepositorySymbol } from '../../eventGuest.repository.interface';
import { IGuestChallengeQueueRepositorySymbol } from '../../guestChallengeQueue.repository.interface';
import { IMemoryRepositorySymbol } from '../../memory.repository.interface';
import { IMemoryLikeRepositorySymbol } from '../../memoryLike.repository.interface';
import { ChallengeRepository } from '../challenge.repository';
import { EventRepository } from '../event.repository';
import { EventAccessRepository } from '../eventAccess.repository';
import { EventConfigRepository } from '../eventConfig.repository';
import { EventGuestRepository } from '../eventGuest.repository';
import { GuestChallengeQueueRepository } from '../guestChallengeQueue.repository';
import { MemoryRepository } from '../memory.repository';
import { MemoryLikeRepository } from '../memoryLike.repository';

import { PaymentRepository } from '@/module/billing/repositories/implementations/payment.repository';
import { IPaymentRepositorySymbol } from '@/module/billing/repositories/payment.repository.interface';
import { PrismaModule } from '@/shared/infra/database/prisma/prisma.module';
import { AlsModule } from '@/shared/services/als/als.module';

@Module({
  imports: [PrismaModule, AlsModule],
  providers: [
    {
      provide: IEventConfigRepositorySymbol,
      useClass: EventConfigRepository,
    },
    {
      provide: IEventAccessRepositorySymbol,
      useClass: EventAccessRepository,
    },
    {
      provide: IEventRepositorySymbol,
      useClass: EventRepository,
    },
    {
      provide: IEventGuestRepositorySymbol,
      useClass: EventGuestRepository,
    },
    {
      provide: IChallengeRepositorySymbol,
      useClass: ChallengeRepository,
    },
    {
      provide: IGuestChallengeQueueRepositorySymbol,
      useClass: GuestChallengeQueueRepository,
    },
    {
      provide: IMemoryRepositorySymbol,
      useClass: MemoryRepository,
    },
    {
      provide: IMemoryLikeRepositorySymbol,
      useClass: MemoryLikeRepository,
    },
    {
      provide: IPaymentRepositorySymbol,
      useClass: PaymentRepository,
    },
  ],
  exports: [
    IEventRepositorySymbol,
    IEventGuestRepositorySymbol,
    IChallengeRepositorySymbol,
    IGuestChallengeQueueRepositorySymbol,
    IMemoryRepositorySymbol,
    IMemoryLikeRepositorySymbol,
  ],
})
export class EventRepositoryFactory {}
