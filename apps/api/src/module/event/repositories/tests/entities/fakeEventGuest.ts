import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { EventGuestModel } from '@prisma/client';

import { insertFakeEvent } from './fakeEvent';

import EventGuest from '@/module/event/domain/eventGuest/eventGuest';
import GuestName from '@/module/event/domain/eventGuest/guestName';
import GuestPhone from '@/module/event/domain/eventGuest/guestPhone';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { isEmpty } from '@/shared/core/utils/undefinedHelpers';

const fakePhone = () => `119${faker.string.numeric(8)}`;

export function fakeEventGuest(overrides?: Partial<EventGuestModel>): EventGuest {
  const phone = overrides && 'phone' in overrides ? overrides.phone : fakePhone();

  return EventGuest.create(
    {
      consentedAt: overrides?.consentedAt ?? new Date(),
      disqualifiedAt: overrides?.disqualifiedAt,
      reentryAttempts: overrides?.reentryAttempts ?? 0,
      lastReentryAttemptAt: overrides?.lastReentryAttemptAt,
      anonymizedAt: overrides?.anonymizedAt,
      eventId: UniqueEntityID.create(overrides?.eventId ?? faker.string.uuid()),
      name: GuestName.create(overrides?.name ?? faker.person.fullName().slice(0, 60)),
      phone: phone ? GuestPhone.create(phone) : undefined,
    },
    new UniqueEntityID(overrides?.id ?? faker.string.uuid()),
  );
}

export async function insertFakeEventGuest(overrides: Partial<EventGuestModel> = {}): Promise<EventGuestModel> {
  if (isEmpty(overrides?.eventId)) {
    const event = await insertFakeEvent();
    overrides.eventId = event.id;
  }

  const eventGuest = fakeEventGuest(overrides);

  return prisma.eventGuestModel.create({
    data: {
      id: eventGuest.id.toValue(),
      eventId: eventGuest.eventId.toValue(),
      name: eventGuest.name.value,
      phone: eventGuest.phone?.value ?? null,
      consentedAt: eventGuest.consentedAt,
      ...overrides,
    },
  });
}
