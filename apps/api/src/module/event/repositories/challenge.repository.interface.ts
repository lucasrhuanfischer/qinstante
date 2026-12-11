import Challenge from '../domain/challenge/challenge';

import { IBaseRepository, SingleEntityResponse } from '@/shared/core/infra/repository.interface';
import { GenericId } from '@/shared/types/common';

export interface IChallengeRepository extends IBaseRepository<Challenge> {
  listByEvent(eventId: GenericId): Promise<Challenge[]>;
  findByIdAndEvent(id: GenericId, eventId: GenericId): SingleEntityResponse<Challenge>;
  countByEvent(eventId: GenericId): Promise<number>;
  countByEventIncludingDeleted(eventId: GenericId): Promise<number>;
}

export const IChallengeRepositorySymbol = Symbol('IChallengeRepository');
