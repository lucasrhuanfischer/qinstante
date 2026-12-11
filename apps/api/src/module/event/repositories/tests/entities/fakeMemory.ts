import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { MemoryModel } from '@prisma/client';

import { insertFakeEvent } from './fakeEvent';

import IpAddress from '@/module/event/domain/ipAddress';
import Memory from '@/module/event/domain/memory/memory';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { isEmpty } from '@/shared/core/utils/undefinedHelpers';

export function fakeMemory(overrides?: Partial<MemoryModel>): Memory {
  const fileId = overrides?.fileId ? new UniqueEntityID(overrides.fileId) : undefined;
  const guestId = overrides?.guestId ? new UniqueEntityID(overrides.guestId) : undefined;
  const challengeId = overrides?.challengeId ? new UniqueEntityID(overrides.challengeId) : undefined;

  return Memory.create(
    {
      identifier: faker.string.uuid(),
      description: faker.lorem.sentence(),
      message: faker.lorem.sentence(),
      ...overrides,
      eventId: UniqueEntityID.create(overrides?.eventId ?? faker.string.uuid()),
      ipAddress: IpAddress.create(overrides?.ipAddress ?? faker.internet.ip()),
      fileId,
      guestId,
      challengeId,
    },
    new UniqueEntityID(overrides?.id ?? faker.string.uuid()),
  );
}

export async function insertFakeMemory(overrides: Partial<MemoryModel> = {}): Promise<MemoryModel> {
  const memory = fakeMemory(overrides);

  if (isEmpty(overrides?.eventId)) {
    const event = await insertFakeEvent();
    overrides.eventId = event.id;
  }

  return prisma.memoryModel.create({
    data: {
      id: memory.id.toValue(),
      eventId: memory.eventId.toValue(),
      fileId: memory.fileId?.toValue(),
      identifier: memory.identifier,
      description: memory.description,
      ipAddress: memory.ipAddress.value,
      message: memory.message,
      ...overrides,
    },
  });
}
