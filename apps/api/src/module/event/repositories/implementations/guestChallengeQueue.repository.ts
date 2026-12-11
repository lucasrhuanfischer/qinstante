import { Injectable } from '@nestjs/common';
import { GuestChallengeQueueModel } from '@prisma/client';

import GuestChallengeQueueItem from '../../domain/challenge/guestChallengeQueueItem';
import GuestChallengeQueueItemMapper from '../../mappers/guestChallengeQueueItem.mapper';
import { IGuestChallengeQueueRepository } from '../guestChallengeQueue.repository.interface';

import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { BaseRepository } from '@/shared/core/infra/prisma/base.repository';
import { filledArray } from '@/shared/core/utils/undefinedHelpers';
import { PrismaService } from '@/shared/infra/database/prisma/prisma.service';
import { Als } from '@/shared/services/als/als.interface';
import { GenericId } from '@/shared/types/common';

@Injectable()
export class GuestChallengeQueueRepository
  extends BaseRepository<'guestChallengeQueueModel', GuestChallengeQueueItem, GuestChallengeQueueModel>
  implements IGuestChallengeQueueRepository
{
  mapper = GuestChallengeQueueItemMapper;
  usesSoftDelete = true;

  constructor(prisma: PrismaService, als: Als) {
    super('guestChallengeQueueModel', prisma, als);
  }

  async listByGuest(guestId: GenericId): Promise<GuestChallengeQueueItem[]> {
    const items = await this.manager().findMany({
      where: { guestId: UniqueEntityID.raw(guestId) },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
    });

    return items.map(this.mapper.toDomain);
  }

  async appendMany(items: GuestChallengeQueueItem[]): Promise<void> {
    if (!filledArray(items)) return;

    await this.manager().createMany({
      data: items.map((item) => this.mapper.toPersistence(item)),
      skipDuplicates: true,
    });
  }

  async moveToEnd(guestId: GenericId, challengeId: GenericId): Promise<void> {
    const rawGuestId = UniqueEntityID.raw(guestId);
    const rawChallengeId = UniqueEntityID.raw(challengeId);

    const { _max } = await this.manager().aggregate({
      where: { guestId: rawGuestId },
      _max: { position: true },
    });

    const position = (_max.position ?? -1) + 1;

    await this.manager().upsert({
      where: { guestId_challengeId: { guestId: rawGuestId, challengeId: rawChallengeId } },
      create: { guestId: rawGuestId, challengeId: rawChallengeId, position },
      update: { position },
    });
  }
}
