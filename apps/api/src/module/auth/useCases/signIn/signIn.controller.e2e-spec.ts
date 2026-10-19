import { faker } from '@faker-js/faker';
import { HttpStatus } from '@nestjs/common';

import SignInErrors from '@/module/auth/useCases/signIn/signIn.error';
import UserPassword from '@/module/user/domain/user/userPassword';
import { insertFakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { request } from '@/shared/test/utils';

describe('SignInController (e2e)', () => {
  describe('POST /v1/auth/sign-in', () => {
    it('should sign in a user successfully', async () => {
      jest.spyOn(UserPassword.prototype, 'compare').mockResolvedValueOnce(true);

      const plainPassword = faker.internet.password();

      const user = await insertFakeUser({ password: plainPassword });

      const result = await request()
        .post('/v1/auth/sign-in')
        .send({
          email: user.email,
          password: plainPassword,
        })
        .expect(HttpStatus.CREATED);

      expect(result.body.data.id).toBe(user.id);
      expect(result.body.meta.tokens.accessToken).toBeDefined();
      expect(result.body.meta.tokens.refreshToken).toBeDefined();
    });

    it('should return 401 when user does not exist', async () => {
      // Mesma resposta de senha incorreta — não revela se o e-mail existe (anti-enumeração).
      const response = await request()
        .post('/v1/auth/sign-in')
        .send({
          email: faker.internet.email(),
          password: faker.internet.password(),
        })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body.message).toBe(new SignInErrors.InvalidCredentials().message);
    });

    it('should return 401 when password is incorrect', async () => {
      const { email, password } = await insertFakeUser();

      const response = await request()
        .post('/v1/auth/sign-in')
        .send({
          email,
          password,
        })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body.message).toBe(new SignInErrors.InvalidCredentials().message);
    });
  });
});
