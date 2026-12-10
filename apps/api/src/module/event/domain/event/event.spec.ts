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
});
