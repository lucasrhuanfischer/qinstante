import MemoryLike from '../domain/memoryLike/memoryLike';

import { IBaseRepository } from '@/shared/core/infra/repository.interface';
import { GenericId } from '@/shared/types/common';

export interface IMemoryLikeRepository extends IBaseRepository<MemoryLike> {
  /** Resolves true only when this call created the like. */
  add(like: MemoryLike): Promise<boolean>;
  /** Resolves true only when this call removed an existing like. */
  remove(memoryId: GenericId, guestId: GenericId): Promise<boolean>;
  findLikedMemoryIds(guestId: GenericId, memoryIds: GenericId[]): Promise<string[]>;
}

export const IMemoryLikeRepositorySymbol = Symbol('IMemoryLikeRepository');
