import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { ChallengeModel } from '@prisma/client';

import { insertFakeEvent } from './fakeEvent';

import Challenge from '@/module/event/domain/challenge/challenge';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { isEmpty } from '@/shared/core/utils/undefinedHelpers';

export function fakeChallenge(overrides?: Partial<ChallengeModel>): Challenge {
  return Challenge.create(
    {
      eventId: UniqueEntityID.create(overrides?.eventId ?? faker.string.uuid()),
      title: overrides?.title ?? `Tire uma foto ${faker.lorem.words(3)}`,
      createdAt: overrides?.createdAt,
      updatedAt: overrides?.updatedAt,
      deletedAt: overrides?.deletedAt,
    },
    new UniqueEntityID(overrides?.id ?? faker.string.uuid()),
  );
}

export async function insertFakeChallenge(overrides: Partial<ChallengeModel> = {}): Promise<ChallengeModel> {
  if (isEmpty(overrides?.eventId)) {
    const event = await insertFakeEvent();
    overrides.eventId = event.id;
  }

  const challenge = fakeChallenge(overrides);

  return prisma.challengeModel.create({
    data: {
      id: challenge.id.toValue(),
      eventId: challenge.eventId.toValue(),
      title: challenge.title,
      ...overrides,
    },
  });
}
