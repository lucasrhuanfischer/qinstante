import { faker } from '@faker-js/faker';

import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';

describe('Event', () => {
  describe('isOwnedBy', () => {
    const event = fakeEvent();

    it('should be true for the owner id', () => {
      expect(event.isOwnedBy(event.userId.toValue())).toBe(true);
    });

    it('should be false for another user id', () => {
      expect(event.isOwnedBy(faker.string.uuid())).toBe(false);
    });

    it('should be false without a user id', () => {
      expect(event.isOwnedBy(undefined)).toBe(false);
      expect(event.isOwnedBy('')).toBe(false);
    });
  });

  describe('challengeWindow', () => {
    const startAt = new Date('2026-12-12T03:00:00.000Z');
    const endAt = new Date('2026-12-13T02:59:59.999Z');
    const event = fakeEvent({ startAt, endAt });

    it.each([
      ['before the start', new Date('2026-12-12T02:59:59.999Z'), 'not_started'],
      ['at the start', startAt, 'active'],
      ['during the event', new Date('2026-12-12T20:00:00.000Z'), 'active'],
      ['at the end', endAt, 'active'],
      ['after the end', new Date('2026-12-13T03:00:00.000Z'), 'finished'],
    ])('should report the window %s', (_, now, expected) => {
      expect(event.challengeWindow(now)).toBe(expected);
    });
  });
});
