import { Module } from '@nestjs/common';

import { AnonymizeExpiredEventGuestsModule } from './anonymizeExpiredEventGuests/anonymizeExpiredEventGuests.module';
import { DisqualifyEventGuestModule } from './disqualifyEventGuest/disqualifyEventGuest.module';
import { IdentifyEventGuestModule } from './identifyEventGuest/identifyEventGuest.module';

@Module({
  imports: [IdentifyEventGuestModule, DisqualifyEventGuestModule, AnonymizeExpiredEventGuestsModule],
})
export class EventGuestModule {}
