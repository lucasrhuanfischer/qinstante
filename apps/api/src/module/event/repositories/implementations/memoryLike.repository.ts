import { Injectable } from '@nestjs/common';
import { MemoryLikeModel } from '@prisma/client';

import MemoryLike from '../../domain/memoryLike/memoryLike';
import MemoryLikeMapper from '../../mappers/memoryLike.mapper';
import { IMemoryLikeRepository } from '../memoryLike.repository.interface';

import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { BaseRepository } from '@/shared/core/infra/prisma/base.repository';
import { filledArray } from '@/shared/core/utils/undefinedHelpers';
import { PrismaService } from '@/shared/infra/database/prisma/prisma.service';
import { Als } from '@/shared/services/als/als.interface';
import { GenericId } from '@/shared/types/common';

@Injectable()
export class MemoryLikeRepository
  extends BaseRepository<'memoryLikeModel', MemoryLike, MemoryLikeModel>
  implements IMemoryLikeRepository
{
  mapper = MemoryLikeMapper;
  usesSoftDelete = false;

  constructor(prisma: PrismaService, als: Als) {
    super('memoryLikeModel', prisma, als);
  }

  // A unique violation aborts the surrounding Postgres transaction, so duplicates are skipped instead of caught.
  async add(like: MemoryLike): Promise<boolean> {
    const { count } = await this.manager().createMany({
      data: [this.mapper.toPersistence(like)],
      skipDuplicates: true,
    });

    return count === 1;
  }

  async remove(memoryId: GenericId, guestId: GenericId): Promise<boolean> {
    const { count } = await this.managerIncludingDeleted().deleteMany({
      where: { memoryId: UniqueEntityID.raw(memoryId), guestId: UniqueEntityID.raw(guestId) },
    });

    return count === 1;
  }

  async findLikedMemoryIds(guestId: GenericId, memoryIds: GenericId[]): Promise<string[]> {
    if (!filledArray(memoryIds)) return [];

    const rows = await this.manager().findMany({
      where: { guestId: UniqueEntityID.raw(guestId), memoryId: { in: memoryIds.map(UniqueEntityID.raw) } },
      select: { memoryId: true },
    });

    return rows.map((row) => row.memoryId);
  }
}
