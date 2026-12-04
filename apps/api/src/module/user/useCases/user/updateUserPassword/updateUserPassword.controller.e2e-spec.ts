import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { HttpStatus } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { v4 as uuid } from 'uuid';

import { insertFakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { UserTypeEnum } from '@/shared/types/user';

describe('UpdateUserPasswordController (e2e)', () => {
  let adminAuthInfos: IAuthenticatedUserData;
  let commonAuthInfos: IAuthenticatedUserData;

  beforeAll(async () => {
    adminAuthInfos = await getAuthenticatedUser(uuid(), UserTypeEnum.ADMIN);
    commonAuthInfos = await getAuthenticatedUser();
  });

  describe('PUT /v1/user/:id/password', () => {
    it('should store the new password hashed', async () => {
      const user = await insertFakeUser();
      const newPassword = 'nova-senha-123';

      const response = await request()
        .put(`/v1/user/${user.id}/password`)
        .set('authorization', `Bearer ${adminAuthInfos.accessToken}`)
        .send({ password: newPassword })
        .expect(HttpStatus.OK);

      const updatedUser = await prisma.userModel.findUnique({ where: { id: user.id } });

      expect(response.body.data.id).toBe(user.id);
      expect(updatedUser.password).not.toBe(newPassword);
      expect(await bcrypt.compare(newPassword, updatedUser.password)).toBe(true);
      expect(updatedUser.email).toBe(user.email);
      expect(updatedUser.name).toBe(user.name);
    });

    it('should return 400 when the password is too short', async () => {
      const user = await insertFakeUser();

      const response = await request()
        .put(`/v1/user/${user.id}/password`)
        .set('authorization', `Bearer ${adminAuthInfos.accessToken}`)
        .send({ password: '123' })
        .expect(HttpStatus.BAD_REQUEST);

      expect(response.body.message).toBe('Senha não tem os requisitos mínimos (6 caracteres).');
    });

    it('should return 404 when the user does not exist', async () => {
      const response = await request()
        .put(`/v1/user/${faker.string.uuid()}/password`)
        .set('authorization', `Bearer ${adminAuthInfos.accessToken}`)
        .send({ password: 'nova-senha-123' })
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.message).toBe('Usuário não encontrado');
    });

    it('should return 403 when the requester is not an admin', async () => {
      const user = await insertFakeUser();

      await request()
        .put(`/v1/user/${user.id}/password`)
        .set('authorization', `Bearer ${commonAuthInfos.accessToken}`)
        .send({ password: 'nova-senha-123' })
        .expect(HttpStatus.FORBIDDEN);
    });
  });
});
