import { HttpStatus } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import { insertFakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { UserTypeEnum } from '@/shared/types/user';

describe('ListUsersController (e2e)', () => {
  let adminAuthInfos: IAuthenticatedUserData;
  let commonAuthInfos: IAuthenticatedUserData;

  beforeAll(async () => {
    adminAuthInfos = await getAuthenticatedUser(uuid(), UserTypeEnum.ADMIN);
    commonAuthInfos = await getAuthenticatedUser();
  });

  describe('GET /v1/user', () => {
    it('should list users without exposing the password', async () => {
      const user = await insertFakeUser();

      const response = await request()
        .get('/v1/user')
        .query({ term: user.email, limit: 10 })
        .set('authorization', `Bearer ${adminAuthInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.meta.total).toBe(1);
      expect(response.body.data[0]).toMatchObject({ id: user.id, name: user.name, email: user.email });
      expect(response.body.data[0]).not.toHaveProperty('password');
    });

    it('should include deleted users only when includeDeleted is true', async () => {
      const term = `deleted-${uuid()}`;
      const user = await insertFakeUser({ email: `${term}@example.com`, deletedAt: new Date() });

      const withoutDeleted = await request()
        .get('/v1/user')
        .query({ term })
        .set('authorization', `Bearer ${adminAuthInfos.accessToken}`)
        .expect(HttpStatus.OK);

      const withDeleted = await request()
        .get('/v1/user')
        .query({ term, includeDeleted: true })
        .set('authorization', `Bearer ${adminAuthInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(withoutDeleted.body.meta.total).toBe(0);
      expect(withDeleted.body.meta.total).toBe(1);
      expect(withDeleted.body.data[0].id).toBe(user.id);
      expect(withDeleted.body.data[0].deletedAt).not.toBeNull();
    });

    it('should filter by type', async () => {
      const response = await request()
        .get('/v1/user')
        .query({ types: [UserTypeEnum.ADMIN], limit: 100 })
        .set('authorization', `Bearer ${adminAuthInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data.every((user) => user.type === UserTypeEnum.ADMIN)).toBe(true);
    });

    it('should return 403 when the requester is not an admin', async () => {
      await request()
        .get('/v1/user')
        .set('authorization', `Bearer ${commonAuthInfos.accessToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });

    it('should sort by the requested column', async () => {
      const term = `sort-${uuid()}`;
      await insertFakeUser({ name: `Bruno ${term}`, email: `b-${term}@example.com` });
      await insertFakeUser({ name: `Ana ${term}`, email: `a-${term}@example.com` });
      await insertFakeUser({ name: `Carla ${term}`, email: `c-${term}@example.com` });

      const asc = await request()
        .get('/v1/user')
        .query({ term, orderBy: 'name', order: 'asc' })
        .set('authorization', `Bearer ${adminAuthInfos.accessToken}`)
        .expect(HttpStatus.OK);

      const desc = await request()
        .get('/v1/user')
        .query({ term, orderBy: 'name', order: 'desc' })
        .set('authorization', `Bearer ${adminAuthInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(asc.body.data.map((user) => user.name.split(' ')[0])).toEqual(['Ana', 'Bruno', 'Carla']);
      expect(desc.body.data.map((user) => user.name.split(' ')[0])).toEqual(['Carla', 'Bruno', 'Ana']);
    });

    it('should ignore a column that is not sortable', async () => {
      await request()
        .get('/v1/user')
        .query({ orderBy: 'password', order: 'asc' })
        .set('authorization', `Bearer ${adminAuthInfos.accessToken}`)
        .expect(HttpStatus.OK);
    });
  });
});
