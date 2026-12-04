import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { HttpStatus } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { insertFakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import getAuthenticatedUser from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { UserTypeEnum } from '@/shared/types/user';

describe('DeleteUserController (e2e)', () => {
  let authInfos: IAuthenticatedUserData;
  let commonAuthInfos: IAuthenticatedUserData;

  beforeAll(async () => {
    authInfos = await getAuthenticatedUser(uuid(), UserTypeEnum.ADMIN);
    commonAuthInfos = await getAuthenticatedUser();
  });

  describe('DELETE /v1/user/:id', () => {
    it('should delete a user successfully', async () => {
      const user = await insertFakeUser();

      await request()
        .delete(`/v1/user/${user.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.NO_CONTENT);

      const deletedUser = await prisma.userModel.findFirst({
        where: {
          id: user.id,
        },
      });

      expect(deletedUser.deletedAt).not.toBeNull();
    });

    it('should delete a user that owns events, keeping the events', async () => {
      const user = await insertFakeUser();
      const event = await insertFakeEvent({ userId: user.id });

      await request()
        .delete(`/v1/user/${user.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.NO_CONTENT);

      const persistedEvent = await prisma.eventModel.findFirst({ where: { id: event.id } });

      expect(persistedEvent).not.toBeNull();
    });

    it('should revoke the access of the deleted user', async () => {
      const deletedUserAuth = await getAuthenticatedUser(uuid());

      await request()
        .delete(`/v1/user/${deletedUserAuth.userId}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.NO_CONTENT);

      await request()
        .get(`/v1/user/${deletedUserAuth.userId}`)
        .set('authorization', `Bearer ${deletedUserAuth.accessToken}`)
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('should return 400 when the admin tries to delete their own account', async () => {
      const response = await request()
        .delete(`/v1/user/${authInfos.userId}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.BAD_REQUEST);

      expect(response.body.message).toBe('Você não pode excluir a sua própria conta');
    });

    it('should return 404 when user does not exist', async () => {
      const response = await request()
        .delete(`/v1/user/${faker.string.uuid()}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.message).toBe('Usuário não encontrado');
    });

    it('should return 403 when the requester is not an admin', async () => {
      const user = await insertFakeUser();

      await request()
        .delete(`/v1/user/${user.id}`)
        .set('authorization', `Bearer ${commonAuthInfos.accessToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });
  });
});
