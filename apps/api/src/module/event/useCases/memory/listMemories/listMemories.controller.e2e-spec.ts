import { HttpStatus } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import { insertFakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import getAuthenticatedEvent, { IAuthenticatedEventData } from '@/shared/test/helpers/getAuthenticatedEvent';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';

describe('ListMemoriesController (e2e)', () => {
  let ownerInfos: IAuthenticatedUserData;
  let otherUserInfos: IAuthenticatedUserData;
  let guestInfos: IAuthenticatedEventData;
  let otherGuestInfos: IAuthenticatedEventData;
  let visibleMemoryId: string;
  let hiddenMemoryId: string;

  beforeAll(async () => {
    ownerInfos = await getAuthenticatedUser();
    otherUserInfos = await getAuthenticatedUser(uuid());
    guestInfos = await getAuthenticatedEvent(uuid(), ownerInfos.userId);
    otherGuestInfos = await getAuthenticatedEvent(uuid(), otherUserInfos.userId);

    visibleMemoryId = (await insertFakeMemory({ eventId: guestInfos.eventId })).id;
    hiddenMemoryId = (await insertFakeMemory({ eventId: guestInfos.eventId, hidden: true })).id;
  });

  const listIds = (body: { data: { id: string }[] }) => body.data.map(({ id }) => id).sort();

  describe('GET /v1/memory', () => {
    it('should return 401 without any token', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId: guestInfos.eventId, hidden: true })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(result.body.message).toBe('Autenticação necessária');
    });

    it('should list hidden memories to the owner', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId: guestInfos.eventId })
        .set('authorization', `Bearer ${ownerInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(listIds(result.body)).toEqual([visibleMemoryId, hiddenMemoryId].sort());
    });

    it('should return 404 to another user', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId: guestInfos.eventId })
        .set('authorization', `Bearer ${otherUserInfos.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(result.body.message).toBe('Evento não encontrado');
    });

    it('should list only visible memories to the guest of the event, even asking for hidden ones', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId: guestInfos.eventId, hidden: true })
        .set('event-token', guestInfos.accessToken)
        .expect(HttpStatus.OK);

      expect(listIds(result.body)).toEqual([visibleMemoryId]);
    });

    it('should return 404 to the guest of another event', async () => {
      await request()
        .get('/v1/memory')
        .query({ eventId: guestInfos.eventId })
        .set('event-token', otherGuestInfos.accessToken)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should not fall back to the event token when the authorization header is invalid', async () => {
      await request()
        .get('/v1/memory')
        .query({ eventId: guestInfos.eventId })
        .set('authorization', 'Bearer invalid')
        .set('event-token', guestInfos.accessToken)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });
});
