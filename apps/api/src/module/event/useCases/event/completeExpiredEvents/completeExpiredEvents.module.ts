import { Module } from '@nestjs/common';

import { CompleteExpiredEventsJob } from './completeExpiredEvents.job';
import { CompleteExpiredEventsService } from './completeExpiredEvents.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';

@Module({
  imports: [EventRepositoryFactory],
  providers: [CompleteExpiredEventsService, CompleteExpiredEventsJob],
})
export class CompleteExpiredEventsModule {}
