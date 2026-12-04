import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { HttpStatus } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import UpdateUserErrors from './updateUser.error';

import { insertFakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import getAuthenticatedUser from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { UserTypeEnum } from '@/shared/types/user';

describe('UpdateUserController (e2e)', () => {
  let authInfos: IAuthenticatedUserData;
  let commonAuthInfos: IAuthenticatedUserData;

  beforeAll(async () => {
    authInfos = await getAuthenticatedUser(uuid(), UserTypeEnum.ADMIN);
    commonAuthInfos = await getAuthenticatedUser();
  });

  describe('PUT /v1/user/update', () => {
    it('should update a user successfully', async () => {
      const user = await insertFakeUser();
      const newName = faker.person.fullName();

      const result = await request()
        .put(`/v1/user/${user.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .send({
          name: newName,
        })
        .expect(HttpStatus.OK);

      const updatedUser = await prisma.userModel.findUnique({
        where: {
          id: user.id,
        },
      });

      expect(result.body.data.id).toBe(user.id);
      expect(updatedUser.name).toBe(newName);
    });

    it('should return 409 when new email is already in use', async () => {
      const user = await insertFakeUser();
      const conflictingUser = await insertFakeUser();

      const response = await request()
        .put(`/v1/user/${user.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .send({
          email: conflictingUser.email,
        })
        .expect(HttpStatus.CONFLICT);

      expect(response.body.message).toBe(new UpdateUserErrors.EmailAlreadyInUse(conflictingUser.email).message);
    });

    it('should return 403 when the requester is not an admin', async () => {
      const user = await insertFakeUser();

      await request()
        .put(`/v1/user/${user.id}`)
        .set('authorization', `Bearer ${commonAuthInfos.accessToken}`)
        .send({ type: UserTypeEnum.ADMIN })
        .expect(HttpStatus.FORBIDDEN);
    });

    it('should return 400 when the admin tries to change their own type', async () => {
      const response = await request()
        .put(`/v1/user/${authInfos.userId}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .send({ type: UserTypeEnum.COMMON })
        .expect(HttpStatus.BAD_REQUEST);

      expect(response.body.message).toBe(new UpdateUserErrors.CannotChangeOwnType().message);
    });
  });
});
