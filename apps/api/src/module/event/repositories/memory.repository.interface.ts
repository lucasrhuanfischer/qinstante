import { MemoryModel } from '@prisma/client';

import { ChallengeCompletion } from '../domain/challenge/services/rankChallengeGuests';
import Memory from '../domain/memory/memory';

import { PaginatedResult, PaginationOrderQuery } from '@/shared/core/infra/pagination.interface';
import {
  IBaseRepository,
  MultiEntityResponse,
  SingleEntityResponse,
} from '@/shared/core/infra/repository.interface';
import { GenericId } from '@/shared/types/common';

export interface ListMemoriesWithFilesByQuery extends PaginationOrderQuery<MemoryModel> {
  hidden?: boolean;
  guestId?: string;
  fromChallenge?: boolean;
}

export interface ListChallengeCompletionsOptions {
  includeDisqualified?: boolean;
}

export interface IMemoryRepository extends IBaseRepository<Memory> {
  findAllByIds(ids: GenericId[]): MultiEntityResponse<Memory>;
  findCompleteById(id: GenericId): SingleEntityResponse<Memory>;
  listWithFiles(eventId: GenericId, query?: ListMemoriesWithFilesByQuery): Promise<PaginatedResult<Memory>>;
  findAllForDownload(ids: GenericId[]): Promise<Memory[]>;
  /** Ordered from the most recently completed challenge to the oldest. */
  findCompletedChallengeIds(guestId: GenericId): Promise<string[]>;
  listChallengeCompletions(
    eventId: GenericId,
    options?: ListChallengeCompletionsOptions,
  ): Promise<ChallengeCompletion[]>;
}

export const IMemoryRepositorySymbol = Symbol('IMemoryRepository');
