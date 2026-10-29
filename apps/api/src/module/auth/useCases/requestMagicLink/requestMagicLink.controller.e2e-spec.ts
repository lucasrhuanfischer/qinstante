import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { HttpStatus } from '@nestjs/common';

import { insertFakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { NodemailerService } from '@/shared/services/mail/implementations/nodemailer/nodemailer.service';
import { request } from '@/shared/test/utils';

describe('RequestMagicLinkController (e2e)', () => {
  beforeAll(() => {
    jest.spyOn(NodemailerService.prototype, 'send').mockResolvedValue(undefined);
  });

  describe('POST /v1/auth/magic-link', () => {
    it('should answer the same way for known and unknown e-mails and only store a link for the known one', async () => {
      const user = await insertFakeUser();
      const unknownEmail = faker.internet.email().toLowerCase();

      const knownResponse = await request()
        .post('/v1/auth/magic-link')
        .send({ email: user.email })
        .expect(HttpStatus.OK);

      const unknownResponse = await request()
        .post('/v1/auth/magic-link')
        .send({ email: unknownEmail })
        .expect(HttpStatus.OK);

      expect(knownResponse.body).toEqual({ data: { sent: true } });
      expect(unknownResponse.body).toEqual(knownResponse.body);

      const knownLinks = await prisma.magicLinkModel.count({ where: { userId: user.id } });
      const unknownUser = await prisma.userModel.findUnique({ where: { email: unknownEmail } });

      expect(knownLinks).toBe(1);
      expect(unknownUser).toBeNull();
    });
  });
});
