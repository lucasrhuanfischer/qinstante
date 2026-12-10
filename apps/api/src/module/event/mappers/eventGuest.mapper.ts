import { EventGuestModel } from '@prisma/client';

import EventGuest from '../domain/eventGuest/eventGuest';
import GuestName from '../domain/eventGuest/guestName';
import GuestPhone from '../domain/eventGuest/guestPhone';
import { EventGuestDTO } from '../dto/eventGuest.dto';

import Mapper from '@/shared/core/domain/Mapper';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';

class BaseEventGuestMapper extends Mapper<EventGuest, EventGuestModel, EventGuestDTO> {
  toDomain(eventGuest: EventGuestModel): EventGuest {
    return EventGuest.create(
      {
        eventId: new UniqueEntityID(eventGuest.eventId),
        name: GuestName.create(eventGuest.name),
        phone: eventGuest.phone ? GuestPhone.create(eventGuest.phone) : undefined,
        consentedAt: eventGuest.consentedAt,
        disqualifiedAt: eventGuest.disqualifiedAt,
        reentryAttempts: eventGuest.reentryAttempts,
        lastReentryAttemptAt: eventGuest.lastReentryAttemptAt,
        anonymizedAt: eventGuest.anonymizedAt,
        createdAt: eventGuest.createdAt,
        updatedAt: eventGuest.updatedAt,
        deletedAt: eventGuest.deletedAt,
      },
      new UniqueEntityID(eventGuest.id),
    );
  }

  toPersistence(eventGuest: EventGuest): EventGuestModel {
    return {
      id: eventGuest.id.toValue(),
      eventId: eventGuest.eventId.toValue(),
      name: eventGuest.name.value,
      phone: eventGuest.phone?.value ?? null,
      consentedAt: eventGuest.consentedAt,
      disqualifiedAt: eventGuest.disqualifiedAt,
      reentryAttempts: eventGuest.reentryAttempts,
      lastReentryAttemptAt: eventGuest.lastReentryAttemptAt,
      anonymizedAt: eventGuest.anonymizedAt,
      createdAt: eventGuest.createdAt,
      updatedAt: eventGuest.updatedAt,
      deletedAt: eventGuest.deletedAt,
    };
  }

  toDTO(eventGuest: EventGuest): EventGuestDTO {
    return {
      id: eventGuest.id.toValue(),
      eventId: eventGuest.eventId.toValue(),
      name: eventGuest.name.value,
      createdAt: eventGuest.createdAt,
      updatedAt: eventGuest.updatedAt,
      deletedAt: eventGuest.deletedAt,
    };
  }
}

const EventGuestMapper = new BaseEventGuestMapper();

export default EventGuestMapper;
