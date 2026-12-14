import { Module } from '@nestjs/common';

import { LookupEventGuestController } from './lookupEventGuest.controller';
import { LookupEventGuestService } from './lookupEventGuest.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [LookupEventGuestController],
  providers: [LookupEventGuestService],
})
export class LookupEventGuestModule {}
