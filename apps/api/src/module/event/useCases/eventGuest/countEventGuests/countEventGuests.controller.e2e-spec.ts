import { HttpStatus } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import { insertFakeEventGuest } from '@/module/event/repositories/tests/entities/fakeEventGuest';
import getAuthenticatedEvent from '@/shared/test/helpers/getAuthenticatedEvent';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { UserTypeEnum } from '@/shared/types/user';

describe('CountEventGuestsController (e2e)', () => {
  let owner: IAuthenticatedUserData;
  let eventId: string;
  let guestToken: string;

  beforeAll(async () => {
    owner = await getAuthenticatedUser(uuid());

    const guestAccess = await getAuthenticatedEvent(uuid(), owner.userId);
    eventId = guestAccess.eventId;
    guestToken = guestAccess.accessToken;

    await insertFakeEventGuest({ eventId });
    await insertFakeEventGuest({ eventId, phone: null, anonymizedAt: new Date() });
    await insertFakeEventGuest({ eventId, disqualifiedAt: new Date() });
    await insertFakeEventGuest({ eventId, deletedAt: new Date() });
    await insertFakeEventGuest();
  });

  describe('GET /v1/event/:eventId/guest-count', () => {
    it('should count identified, anonymized and disqualified guests for the owner, leaving deleted ones out', async () => {
      const result = await request()
        .get(`/v1/event/${eventId}/guest-count`)
        .set('authorization', `Bearer ${owner.accessToken}`)
        .expect(HttpStatus.OK);

      expect(result.body.data).toEqual({ identified: 3 });
    });

    it('should answer 404 to an organizer of another event', async () => {
      const stranger = await getAuthenticatedUser(uuid());

      const result = await request()
        .get(`/v1/event/${eventId}/guest-count`)
        .set('authorization', `Bearer ${stranger.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(result.body.message).toBe('Evento não encontrado');
    });

    it('should answer 404 for an event that does not exist', async () => {
      await request()
        .get(`/v1/event/${uuid()}/guest-count`)
        .set('authorization', `Bearer ${owner.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should let an admin count the guests of any event', async () => {
      const admin = await getAuthenticatedUser(uuid(), UserTypeEnum.ADMIN);

      const result = await request()
        .get(`/v1/event/${eventId}/guest-count`)
        .set('authorization', `Bearer ${admin.accessToken}`)
        .expect(HttpStatus.OK);

      expect(result.body.data).toEqual({ identified: 3 });
    });

    it('should answer 401 to a guest holding only the event token', async () => {
      await request()
        .get(`/v1/event/${eventId}/guest-count`)
        .set('event-token', guestToken)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });
});
