import { HttpStatus } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { insertFakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { UserTypeEnum } from '@/shared/types/user';

describe('FindUserByIdController (e2e)', () => {
  let adminAuthInfos: IAuthenticatedUserData;
  let commonAuthInfos: IAuthenticatedUserData;

  beforeAll(async () => {
    adminAuthInfos = await getAuthenticatedUser(uuid(), UserTypeEnum.ADMIN);
    commonAuthInfos = await getAuthenticatedUser();
  });

  describe('GET /v1/user/:id', () => {
    it('should let a common user read their own data', async () => {
      const response = await request()
        .get(`/v1/user/${commonAuthInfos.userId}`)
        .set('authorization', `Bearer ${commonAuthInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.data.id).toBe(commonAuthInfos.userId);
      expect(response.body.data).not.toHaveProperty('password');
    });

    it('should let an admin read any user', async () => {
      const user = await insertFakeUser();

      const response = await request()
        .get(`/v1/user/${user.id}`)
        .set('authorization', `Bearer ${adminAuthInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.data).toMatchObject({ id: user.id, email: user.email, type: UserTypeEnum.COMMON });
    });

    it('should return the number of events of the user', async () => {
      const user = await insertFakeUser();
      await insertFakeEvent({ userId: user.id });
      await insertFakeEvent({ userId: user.id });
      await insertFakeEvent({ userId: user.id, deletedAt: new Date() });

      const response = await request()
        .get(`/v1/user/${user.id}`)
        .set('authorization', `Bearer ${adminAuthInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.data.eventsCount).toBe(2);
    });

    it('should let an admin read a deleted user', async () => {
      const deletedAt = new Date();
      const user = await insertFakeUser({ deletedAt });

      const response = await request()
        .get(`/v1/user/${user.id}`)
        .set('authorization', `Bearer ${adminAuthInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.data.id).toBe(user.id);
      expect(new Date(response.body.data.deletedAt)).toEqual(deletedAt);
    });

    it('should return 404 when a common user reads someone else', async () => {
      const user = await insertFakeUser();

      const response = await request()
        .get(`/v1/user/${user.id}`)
        .set('authorization', `Bearer ${commonAuthInfos.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.message).toBe('Usuário não encontrado');
    });
  });
});
