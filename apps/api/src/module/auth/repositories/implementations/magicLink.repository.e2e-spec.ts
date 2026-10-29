import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { addMinutes, subMinutes } from 'date-fns';

import { MagicLinkRepository } from './magicLink.repository';

import { insertFakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { PrismaService } from '@/shared/infra/database/prisma/prisma.service';
import { Als } from '@/shared/services/als/als.interface';
import { app } from '@/shared/test/setup';

const insertMagicLink = async (expiresAt: Date) => {
  const user = await insertFakeUser();

  return prisma.magicLinkModel.create({
    data: { userId: user.id, token: faker.string.alphanumeric(64), expiresAt },
  });
};

describe('MagicLinkRepository (e2e)', () => {
  let repository: MagicLinkRepository;

  beforeAll(() => {
    repository = new MagicLinkRepository(app.get(PrismaService), app.get(Als));
  });

  describe('consumeIfAvailable', () => {
    it('should let only one of two simultaneous consumptions of the same link succeed', async () => {
      const magicLink = await insertMagicLink(addMinutes(new Date(), 30));

      const results = await Promise.all([
        repository.consumeIfAvailable(magicLink.id, new Date()),
        repository.consumeIfAvailable(magicLink.id, new Date()),
      ]);

      const stored = await prisma.magicLinkModel.findUnique({ where: { id: magicLink.id } });

      expect(results.filter(Boolean)).toHaveLength(1);
      expect(stored.consumedAt).not.toBeNull();
    });

    it('should not consume an expired link', async () => {
      const magicLink = await insertMagicLink(subMinutes(new Date(), 1));

      const result = await repository.consumeIfAvailable(magicLink.id, new Date());
      const stored = await prisma.magicLinkModel.findUnique({ where: { id: magicLink.id } });

      expect(result).toBe(false);
      expect(stored.consumedAt).toBeNull();
    });
  });
});
