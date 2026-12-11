import { prisma } from '@database/index';
import { addDays, startOfDay, subDays } from 'date-fns';

import { IEventGuestRepository, IEventGuestRepositorySymbol } from '../eventGuest.repository.interface';

import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { insertFakeEventGuest } from '@/module/event/repositories/tests/entities/fakeEventGuest';
import { app } from '@/shared/test/setup';

describe('EventGuestRepository (e2e)', () => {
  let repository: IEventGuestRepository;

  beforeAll(() => {
    repository = app.get<IEventGuestRepository>(IEventGuestRepositorySymbol, { strict: false });
  });

  describe('anonymizeExpired', () => {
    it('should erase phones of expired and deleted events only, keeping the name', async () => {
      const today = startOfDay(new Date());

      const expiredEvent = await insertFakeEvent({ availableUntil: subDays(today, 2) });
      const deletedEvent = await insertFakeEvent({ availableUntil: addDays(today, 10), deletedAt: new Date() });
      const activeEvent = await insertFakeEvent({ availableUntil: addDays(today, 10) });
      const lastDayEvent = await insertFakeEvent({ availableUntil: today });

      const expiredGuest = await insertFakeEventGuest({ eventId: expiredEvent.id, name: 'Ana Souza' });
      const deletedGuest = await insertFakeEventGuest({ eventId: deletedEvent.id });
      const activeGuest = await insertFakeEventGuest({ eventId: activeEvent.id });
      const lastDayGuest = await insertFakeEventGuest({ eventId: lastDayEvent.id });

      const count = await repository.anonymizeExpired(today);

      const find = (id: string) => prisma.eventGuestModel.findUnique({ where: { id } });

      const expired = await find(expiredGuest.id);
      expect(expired.phone).toBeNull();
      expect(expired.anonymizedAt).toBeInstanceOf(Date);
      expect(expired.name).toBe('Ana Souza');

      expect((await find(deletedGuest.id)).phone).toBeNull();
      expect((await find(activeGuest.id)).phone).toBe(activeGuest.phone);
      expect((await find(activeGuest.id)).anonymizedAt).toBeNull();
      expect((await find(lastDayGuest.id)).phone).toBe(lastDayGuest.phone);

      expect(count).toBeGreaterThanOrEqual(2);
      expect(await repository.anonymizeExpired(today)).toBe(0);
    });
  });

  describe('reserveReentryAttempt', () => {
    it('should count attempts inside the window and restart it once expired', async () => {
      const guest = await insertFakeEventGuest();
      const now = new Date();
      const windowStart = subDays(now, 1);

      expect(await repository.reserveReentryAttempt(guest.id, now, windowStart)).toBe(1);
      expect(await repository.reserveReentryAttempt(guest.id, now, windowStart)).toBe(2);

      const later = addDays(now, 1);
      expect(await repository.reserveReentryAttempt(guest.id, later, addDays(now, 1))).toBe(1);
    });

    it('should not let parallel attempts read the same count', async () => {
      const guest = await insertFakeEventGuest();
      const now = new Date();

      const attempts = await Promise.all(
        Array.from({ length: 10 }, () => repository.reserveReentryAttempt(guest.id, now, subDays(now, 1))),
      );

      expect(attempts.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });
  });
});
