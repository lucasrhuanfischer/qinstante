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
  });
});
