import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { HttpStatus } from '@nestjs/common';
import { addMinutes, subMinutes } from 'date-fns';

import { insertFakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { request } from '@/shared/test/utils';

const insertMagicLink = async (userId: string, expiresAt = addMinutes(new Date(), 30)) =>
  prisma.magicLinkModel.create({
    data: { userId, token: faker.string.alphanumeric(64), expiresAt },
  });

describe('VerifyMagicLinkController (e2e)', () => {
  describe('POST /v1/auth/magic-link/verify', () => {
    it('should exchange the token for a session only once', async () => {
      const user = await insertFakeUser();
      const magicLink = await insertMagicLink(user.id);

      const first = await request()
        .post('/v1/auth/magic-link/verify')
        .send({ token: magicLink.token })
        .expect(HttpStatus.OK);

      expect(first.body.data.id).toBe(user.id);
      expect(first.body.meta.tokens.accessToken).toEqual(expect.any(String));

      const stored = await prisma.magicLinkModel.findUnique({ where: { id: magicLink.id } });

      expect(stored.consumedAt).not.toBeNull();

      const second = await request()
        .post('/v1/auth/magic-link/verify')
        .send({ token: magicLink.token })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(second.body).toMatchObject({ statusCode: HttpStatus.UNAUTHORIZED, code: 'MAGIC_LINK_INVALID' });
    });

    it('should return 401 MAGIC_LINK_EXPIRED for an expired token', async () => {
      const user = await insertFakeUser();
      const magicLink = await insertMagicLink(user.id, subMinutes(new Date(), 1));

      const response = await request()
        .post('/v1/auth/magic-link/verify')
        .send({ token: magicLink.token })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body).toMatchObject({ statusCode: HttpStatus.UNAUTHORIZED, code: 'MAGIC_LINK_EXPIRED' });
    });

    it('should return 401 MAGIC_LINK_INVALID for an unknown token', async () => {
      const response = await request()
        .post('/v1/auth/magic-link/verify')
        .send({ token: faker.string.alphanumeric(64) })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body.code).toBe('MAGIC_LINK_INVALID');
    });
  });
});
