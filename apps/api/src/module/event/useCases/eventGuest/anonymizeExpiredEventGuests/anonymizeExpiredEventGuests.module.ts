import { Module } from '@nestjs/common';

import { AnonymizeExpiredEventGuestsJob } from './anonymizeExpiredEventGuests.job';
import { AnonymizeExpiredEventGuestsService } from './anonymizeExpiredEventGuests.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';

@Module({
  imports: [EventRepositoryFactory],
  providers: [AnonymizeExpiredEventGuestsService, AnonymizeExpiredEventGuestsJob],
})
export class AnonymizeExpiredEventGuestsModule {}
