import { Module } from '@nestjs/common';

import { AnonymizeExpiredEventGuestsModule } from './anonymizeExpiredEventGuests/anonymizeExpiredEventGuests.module';
import { CountEventGuestsModule } from './countEventGuests/countEventGuests.module';
import { DisqualifyEventGuestModule } from './disqualifyEventGuest/disqualifyEventGuest.module';
import { IdentifyEventGuestModule } from './identifyEventGuest/identifyEventGuest.module';

@Module({
  imports: [
    IdentifyEventGuestModule,
    DisqualifyEventGuestModule,
    AnonymizeExpiredEventGuestsModule,
    CountEventGuestsModule,
  ],
})
export class EventGuestModule {}
