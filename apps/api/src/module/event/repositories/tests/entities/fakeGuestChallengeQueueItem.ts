import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { GuestChallengeQueueModel } from '@prisma/client';

import GuestChallengeQueueItem from '@/module/event/domain/challenge/guestChallengeQueueItem';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';

export function fakeGuestChallengeQueueItem(
  overrides?: Partial<GuestChallengeQueueModel>,
): GuestChallengeQueueItem {
  return GuestChallengeQueueItem.create(
    {
      guestId: UniqueEntityID.create(overrides?.guestId ?? faker.string.uuid()),
      challengeId: UniqueEntityID.create(overrides?.challengeId ?? faker.string.uuid()),
      position: overrides?.position ?? 0,
    },
    new UniqueEntityID(overrides?.id ?? faker.string.uuid()),
  );
}

export async function insertFakeGuestChallengeQueueItem(
  overrides: Pick<GuestChallengeQueueModel, 'guestId' | 'challengeId'> & Partial<GuestChallengeQueueModel>,
): Promise<GuestChallengeQueueModel> {
  const item = fakeGuestChallengeQueueItem(overrides);

  return prisma.guestChallengeQueueModel.create({
    data: {
      id: item.id.toValue(),
      guestId: item.guestId.toValue(),
      challengeId: item.challengeId.toValue(),
      position: item.position,
      ...overrides,
    },
  });
}
