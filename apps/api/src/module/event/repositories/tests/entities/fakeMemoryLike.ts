import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { MemoryLikeModel } from '@prisma/client';

import MemoryLike from '@/module/event/domain/memoryLike/memoryLike';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';

export function fakeMemoryLike(overrides?: Partial<MemoryLikeModel>): MemoryLike {
  return MemoryLike.create(
    {
      memoryId: UniqueEntityID.create(overrides?.memoryId ?? faker.string.uuid()),
      guestId: UniqueEntityID.create(overrides?.guestId ?? faker.string.uuid()),
    },
    new UniqueEntityID(overrides?.id ?? faker.string.uuid()),
  );
}

export async function insertFakeMemoryLike(
  overrides: Pick<MemoryLikeModel, 'memoryId' | 'guestId'> & Partial<MemoryLikeModel>,
): Promise<MemoryLikeModel> {
  const like = fakeMemoryLike(overrides);

  return prisma.memoryLikeModel.create({
    data: {
      id: like.id.toValue(),
      memoryId: like.memoryId.toValue(),
      guestId: like.guestId.toValue(),
      ...overrides,
    },
  });
}
