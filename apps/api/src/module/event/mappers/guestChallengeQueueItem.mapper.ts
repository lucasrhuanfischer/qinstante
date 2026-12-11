import { GuestChallengeQueueModel } from '@prisma/client';

import GuestChallengeQueueItem from '../domain/challenge/guestChallengeQueueItem';

import Mapper from '@/shared/core/domain/Mapper';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';

class BaseGuestChallengeQueueItemMapper extends Mapper<GuestChallengeQueueItem, GuestChallengeQueueModel> {
  toDomain(item: GuestChallengeQueueModel): GuestChallengeQueueItem {
    return GuestChallengeQueueItem.create(
      {
        guestId: new UniqueEntityID(item.guestId),
        challengeId: new UniqueEntityID(item.challengeId),
        position: item.position,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        deletedAt: item.deletedAt,
      },
      new UniqueEntityID(item.id),
    );
  }

  toPersistence(item: GuestChallengeQueueItem): GuestChallengeQueueModel {
    return {
      id: item.id.toValue(),
      guestId: item.guestId.toValue(),
      challengeId: item.challengeId.toValue(),
      position: item.position,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      deletedAt: item.deletedAt,
    };
  }
}

const GuestChallengeQueueItemMapper = new BaseGuestChallengeQueueItemMapper();

export default GuestChallengeQueueItemMapper;
