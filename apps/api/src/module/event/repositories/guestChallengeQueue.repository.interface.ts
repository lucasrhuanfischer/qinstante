import GuestChallengeQueueItem from '../domain/challenge/guestChallengeQueueItem';

import { IBaseRepository } from '@/shared/core/infra/repository.interface';
import { GenericId } from '@/shared/types/common';

export interface IGuestChallengeQueueRepository extends IBaseRepository<GuestChallengeQueueItem> {
  listByGuest(guestId: GenericId): Promise<GuestChallengeQueueItem[]>;
  appendMany(items: GuestChallengeQueueItem[]): Promise<void>;
  moveToEnd(guestId: GenericId, challengeId: GenericId): Promise<void>;
}

export const IGuestChallengeQueueRepositorySymbol = Symbol('IGuestChallengeQueueRepository');
