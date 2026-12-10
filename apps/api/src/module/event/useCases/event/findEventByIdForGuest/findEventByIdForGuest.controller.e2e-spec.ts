import { HttpStatus } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import getAuthenticatedEvent, { IAuthenticatedEventData } from '@/shared/test/helpers/getAuthenticatedEvent';
import { request } from '@/shared/test/utils';

describe('FindEventByIdForGuestController (e2e)', () => {
  let guestInfos: IAuthenticatedEventData;
  let otherGuestInfos: IAuthenticatedEventData;

  beforeAll(async () => {
    guestInfos = await getAuthenticatedEvent(uuid());
    otherGuestInfos = await getAuthenticatedEvent(uuid());
  });

  describe('GET /v1/event/guest/:id', () => {
    it('should return the event of the guest token', async () => {
      const result = await request()
        .get(`/v1/event/guest/${guestInfos.eventId}`)
        .set('event-token', guestInfos.accessToken)
        .expect(HttpStatus.OK);

      expect(result.body.data.id).toBe(guestInfos.eventId);
    });

    it('should return 404 for an event other than the one of the guest token', async () => {
      const result = await request()
        .get(`/v1/event/guest/${otherGuestInfos.eventId}`)
        .set('event-token', guestInfos.accessToken)
        .expect(HttpStatus.NOT_FOUND);

      expect(result.body.message).toBe('Evento não encontrado');
    });
  });
});
