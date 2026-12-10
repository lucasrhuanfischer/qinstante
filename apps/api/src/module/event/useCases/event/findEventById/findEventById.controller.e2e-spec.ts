import { HttpStatus } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import getAuthenticatedEvent from '@/shared/test/helpers/getAuthenticatedEvent';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { UserTypeEnum } from '@/shared/types/user';

describe('FindEventByIdController (e2e)', () => {
  let authInfos: IAuthenticatedUserData;
  let adminInfos: IAuthenticatedUserData;

  beforeAll(async () => {
    authInfos = await getAuthenticatedUser();
    adminInfos = await getAuthenticatedUser(uuid(), UserTypeEnum.ADMIN);
  });

  describe('GET /v1/event/:id', () => {
    it('should return the event to its owner', async () => {
      const event = await insertFakeEvent({ userId: authInfos.userId });

      const result = await request()
        .get(`/v1/event/${event.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(result.body.data.id).toBe(event.id);
    });

    it('should return 404 when the event belongs to another user', async () => {
      const event = await insertFakeEvent();

      const result = await request()
        .get(`/v1/event/${event.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(result.body.message).toBe('Evento não encontrado');
    });

    it('should let an admin read an event of another user', async () => {
      const event = await insertFakeEvent();

      const result = await request()
        .get(`/v1/event/${event.id}`)
        .set('authorization', `Bearer ${adminInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(result.body.data.id).toBe(event.id);
    });

    it('should reject a guest token', async () => {
      const { eventId, accessToken } = await getAuthenticatedEvent();

      await request()
        .get(`/v1/event/${eventId}`)
        .set('event-token', accessToken)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });
});
