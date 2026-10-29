import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { HttpStatus } from '@nestjs/common';

import { insertFakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { NodemailerService } from '@/shared/services/mail/implementations/nodemailer/nodemailer.service';
import { request } from '@/shared/test/utils';

describe('SignUpPasswordlessController (e2e)', () => {
  beforeAll(() => {
    jest.spyOn(NodemailerService.prototype, 'send').mockResolvedValue(undefined);
  });

  describe('POST /v1/auth/sign-up-passwordless', () => {
    it('should create the account, store a magic link and return a session', async () => {
      const email = faker.internet.email().toLowerCase();

      const result = await request()
        .post('/v1/auth/sign-up-passwordless')
        .send({ email })
        .expect(HttpStatus.OK);

      expect(result.body.data.email).toBe(email);
      expect(result.body.data.password).toBeUndefined();
      expect(result.body.meta.tokens.accessToken).toEqual(expect.any(String));

      const user = await prisma.userModel.findUnique({ where: { email } });
      const magicLinks = await prisma.magicLinkModel.findMany({ where: { userId: user.id } });

      expect(user.id).toBe(result.body.data.id);
      expect(magicLinks).toHaveLength(1);
      expect(magicLinks[0].consumedAt).toBeNull();
    });

    it('should return 409 with a stable code when the e-mail already has an account', async () => {
      const user = await insertFakeUser();

      const response = await request()
        .post('/v1/auth/sign-up-passwordless')
        .send({ email: user.email })
        .expect(HttpStatus.CONFLICT);

      expect(response.body).toMatchObject({ statusCode: HttpStatus.CONFLICT, code: 'EMAIL_ALREADY_EXISTS' });
    });

    it('should return 400 when the e-mail is invalid', async () => {
      const response = await request()
        .post('/v1/auth/sign-up-passwordless')
        .send({ email: 'not-an-email' })
        .expect(HttpStatus.BAD_REQUEST);

      expect(response.body.statusCode).toBe(HttpStatus.BAD_REQUEST);
      expect(response.body.code).toBeUndefined();
    });
  });

  describe('GET /v1/auth/sign-up-passwordless/status', () => {
    it('should report the passwordless sign-up flag without authentication', async () => {
      const response = await request().get('/v1/auth/sign-up-passwordless/status').expect(HttpStatus.OK);

      expect(response.body.data).toEqual({ enabled: true });
    });
  });
});
