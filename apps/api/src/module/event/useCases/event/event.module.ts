import { Module } from '@nestjs/common';

import { CompleteExpiredEventsModule } from './completeExpiredEvents/completeExpiredEvents.module';
import { CreateEventModule } from './createEvent/createEvent.module';
import { DeleteEventModule } from './deleteEvent/deleteEvent.module';
import { FindEventByIdModule } from './findEventById/findEventById.module';
import { FindEventByIdForGuestModule } from './findEventByIdForGuest/findEventByIdForGuest.module';
import { FindEventBySlugModule } from './findEventBySlug/findEventBySlug.module';
import { ListEventsModule } from './listEvents/listEvents.module';
import { SyncEventPaymentModule } from './syncEventPayment/syncEventPayment.module';
import { UpdateEventModule } from './updateEvent/updateEvent.module';

@Module({
  imports: [
    DeleteEventModule,
    CreateEventModule,
    UpdateEventModule,
    FindEventByIdModule,
    ListEventsModule,
    FindEventByIdForGuestModule,
    FindEventBySlugModule,
    CompleteExpiredEventsModule,
    SyncEventPaymentModule,
  ],
})
export class EventModule {}
