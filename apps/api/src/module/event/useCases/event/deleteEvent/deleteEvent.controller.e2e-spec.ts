import { prisma } from '@database/index';
import { HttpStatus } from '@nestjs/common';

import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import getAuthenticatedUser from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';

describe('DeleteEventController (e2e)', () => {
  let authInfos: IAuthenticatedUserData;

  beforeAll(async () => {
    authInfos = await getAuthenticatedUser();
  });

  describe('DELETE /v1/event/:id', () => {
    it('should delete an event successfully', async () => {
      const event = await insertFakeEvent({ userId: authInfos.userId });

      await request()
        .delete(`/v1/event/${event.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.NO_CONTENT);

      const deletedEvent = await prisma.eventModel.findFirst({
        where: {
          id: event.id,
          deletedAt: null,
        },
      });

      expect(deletedEvent).toBeNull();
    });

    it('should return 404 and keep the event when it belongs to another user', async () => {
      const event = await insertFakeEvent();

      const response = await request()
        .delete(`/v1/event/${event.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.message).toBe('Evento não encontrado');

      const untouchedEvent = await prisma.eventModel.findFirst({ where: { id: event.id, deletedAt: null } });

      expect(untouchedEvent).not.toBeNull();
    });
  });
});
