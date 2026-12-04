import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { HttpStatus } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { insertFakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import getAuthenticatedUser from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { UserTypeEnum } from '@/shared/types/user';

async function insertEventWithOneDeletedMemory(userId: string) {
  const slug = `list-${uuid().slice(0, 8)}`;
  const event = await insertFakeEvent({ userId, slug });

  const kept = await insertFakeMemory({ eventId: event.id });
  const hidden = await insertFakeMemory({ eventId: event.id, hidden: true });
  const deleted = await insertFakeMemory({ eventId: event.id, deletedAt: new Date() });

  return { event, kept, hidden, deleted };
}

describe('ListEventsController (e2e)', () => {
  describe('GET /v1/event', () => {
    it('should leave deleted memories out of the count and the list of the owner', async () => {
      const { userId, accessToken } = await getAuthenticatedUser(uuid());
      const { event, kept, hidden, deleted } = await insertEventWithOneDeletedMemory(userId);

      const response = await request()
        .get('/v1/event')
        .set('authorization', `Bearer ${accessToken}`)
        .expect(HttpStatus.OK);

      const listed = response.body.data.find((item: { id: string }) => item.id === event.id);
      const memoryIds = listed.memories.map((memory: { id: string }) => memory.id);

      expect(listed.totalMemories).toBe(2);
      expect(memoryIds).toEqual(expect.arrayContaining([kept.id, hidden.id]));
      expect(memoryIds).not.toContain(deleted.id);
    });

    it('should leave deleted memories out of the admin list', async () => {
      const adminId = uuid();

      await prisma.userModel.create({
        data: {
          id: adminId,
          name: faker.person.fullName(),
          email: faker.internet.email(),
          password: faker.internet.password(),
          type: UserTypeEnum.ADMIN,
        },
      });

      const { accessToken } = await getAuthenticatedUser(adminId);
      const owner = await getAuthenticatedUser(uuid());
      const { event, deleted } = await insertEventWithOneDeletedMemory(owner.userId);

      const response = await request()
        .get('/v1/event')
        .query({ term: event.slug })
        .set('authorization', `Bearer ${accessToken}`)
        .expect(HttpStatus.OK);

      const listed = response.body.data.find((item: { id: string }) => item.id === event.id);

      expect(listed.totalMemories).toBe(2);
      expect(listed.memories.map((memory: { id: string }) => memory.id)).not.toContain(deleted.id);
    });

    it('should let an admin list only the events of a given user', async () => {
      const admin = await getAuthenticatedUser(uuid(), UserTypeEnum.ADMIN);
      const owner = await getAuthenticatedUser(uuid());
      const ownerEvent = await insertFakeEvent({ userId: owner.userId });
      const otherEvent = await insertFakeEvent();

      const response = await request()
        .get('/v1/event')
        .query({ userId: owner.userId })
        .set('authorization', `Bearer ${admin.accessToken}`)
        .expect(HttpStatus.OK);

      const ids = response.body.data.map((item: { id: string }) => item.id);

      expect(response.body.meta.total).toBe(1);
      expect(ids).toEqual([ownerEvent.id]);
      expect(ids).not.toContain(otherEvent.id);
    });

    it('should ignore the user filter for a common user', async () => {
      const requester = await getAuthenticatedUser(uuid());
      const other = await getAuthenticatedUser(uuid());
      const otherEvent = await insertFakeEvent({ userId: other.userId });

      const response = await request()
        .get('/v1/event')
        .query({ userId: other.userId })
        .set('authorization', `Bearer ${requester.accessToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.data.map((item: { id: string }) => item.id)).not.toContain(otherEvent.id);
    });
  });
});
