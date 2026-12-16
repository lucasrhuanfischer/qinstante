import { Injectable } from '@nestjs/common';
import { MemoryModel, Prisma } from '@prisma/client';

import { ChallengeCompletion } from '../../domain/challenge/services/rankChallengeGuests';
import Memory from '../../domain/memory/memory';
import MemoryMapper from '../../mappers/memory.mapper';
import {
  IMemoryRepository,
  ListChallengeCompletionsOptions,
  ListMemoriesWithFilesByQuery,
} from '../memory.repository.interface';

import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { PaginatedResult } from '@/shared/core/infra/pagination.interface';
import { BaseRepository } from '@/shared/core/infra/prisma/base.repository';
import { isEmpty } from '@/shared/core/utils/undefinedHelpers';
import { PrismaService } from '@/shared/infra/database/prisma/prisma.service';
import { Als } from '@/shared/services/als/als.interface';
import { GenericId } from '@/shared/types/common';

const MOST_LIKED_TIEBREAKER: Prisma.MemoryModelOrderByWithRelationInput[] = [
  { createdAt: 'desc' },
  { id: 'desc' },
];

@Injectable()
export class MemoryRepository
  extends BaseRepository<'memoryModel', Memory, MemoryModel>
  implements IMemoryRepository
{
  mapper = MemoryMapper;
  usesSoftDelete = true;

  constructor(prisma: PrismaService, als: Als) {
    super('memoryModel', prisma, als);
  }

  async findAllByIds(ids: GenericId[]): Promise<Memory[]> {
    const memories = await this.manager().findMany({
      where: { id: { in: ids.map(UniqueEntityID.raw) } },
      include: { file: true },
    });
    return memories.map(this.mapper.toDomain);
  }

  async findCompleteById(id: GenericId): Promise<Memory> {
    const memory = await this.manager().findUnique({
      where: { id: UniqueEntityID.raw(id) },
      include: {
        file: true,
      },
    });
    return this.mapper.toDomainOrNull(memory);
  }

  async listWithFiles(
    eventId: GenericId,
    query?: ListMemoriesWithFilesByQuery,
  ): Promise<PaginatedResult<Memory>> {
    const { orderBy, order, hidden, guestId, fromChallenge } = query;
    const { page, take, skip } = this.getPaginationParams(query);

    const where: Prisma.MemoryModelWhereInput = {
      eventId: UniqueEntityID.raw(eventId),
      ...(!isEmpty(hidden) && { hidden }),
      ...(guestId && { guestId }),
      ...(fromChallenge && { challengeId: { not: null } }),
    };

    let ordination: Prisma.MemoryModelOrderByWithRelationInput | Prisma.MemoryModelOrderByWithRelationInput[];

    if (orderBy === 'likeCount') {
      ordination = [{ likeCount: order ?? 'desc' }, ...MOST_LIKED_TIEBREAKER];
    } else if (orderBy && Object.keys(Prisma.MemoryModelScalarFieldEnum).includes(orderBy)) {
      ordination = { ...(orderBy && order && { [orderBy]: order }) };
    }

    const [memories, total] = await Promise.all([
      await this.manager().findMany({ skip, take, where, include: { file: true }, orderBy: ordination }),
      await this.manager().count({ where }),
    ]);

    return {
      data: memories.map(this.mapper.toDomain),
      meta: this.buildPaginationMeta(total, page, take),
    };
  }

  async findAllForDownload(ids: GenericId[]): Promise<Memory[]> {
    const memories = await this.manager().findMany({
      where: { id: { in: ids.map(UniqueEntityID.raw) } },
      include: { file: true },
    });

    return memories.map(this.mapper.toDomain);
  }

  async findCompletedChallengeIds(guestId: GenericId): Promise<string[]> {
    const rows = await this.manager().findMany({
      where: {
        guestId: UniqueEntityID.raw(guestId),
        hidden: false,
        challengeId: { not: null },
        challenge: { deletedAt: null },
      },
      select: { challengeId: true },
      orderBy: { createdAt: 'desc' },
    });

    return [...new Set(rows.map((row) => row.challengeId))];
  }

  async listChallengeCompletions(
    eventId: GenericId,
    options?: ListChallengeCompletionsOptions,
  ): Promise<ChallengeCompletion[]> {
    const rows = await this.manager().groupBy({
      by: ['guestId', 'challengeId'],
      where: {
        eventId: UniqueEntityID.raw(eventId),
        hidden: false,
        guestId: { not: null },
        challengeId: { not: null },
        challenge: { deletedAt: null },
        guest: options?.includeDisqualified ? { deletedAt: null } : { deletedAt: null, disqualifiedAt: null },
      },
      _min: { createdAt: true },
    });

    return rows.map((row) => ({
      guestId: row.guestId,
      challengeId: row.challengeId,
      doneAt: row._min.createdAt,
    }));
  }

  async incrementLikeCount(id: GenericId, delta: 1 | -1): Promise<number> {
    const { likeCount } = await this.manager().update({
      where: { id: UniqueEntityID.raw(id) },
      data: { likeCount: { increment: delta } },
      select: { likeCount: true },
    });

    return likeCount;
  }

  async listMostLiked(eventId: GenericId, limit: number): Promise<Memory[]> {
    const memories = await this.manager().findMany({
      where: { eventId: UniqueEntityID.raw(eventId), hidden: false, likeCount: { gt: 0 } },
      orderBy: [{ likeCount: 'desc' }, ...MOST_LIKED_TIEBREAKER],
      take: limit,
      include: { file: true },
    });

    return memories.map(this.mapper.toDomain);
  }
}
