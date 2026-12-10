import { Injectable } from '@nestjs/common';
import { ChallengeModel } from '@prisma/client';

import Challenge from '../../domain/challenge/challenge';
import ChallengeMapper from '../../mappers/challenge.mapper';
import { IChallengeRepository } from '../challenge.repository.interface';

import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { BaseRepository } from '@/shared/core/infra/prisma/base.repository';
import { PrismaService } from '@/shared/infra/database/prisma/prisma.service';
import { Als } from '@/shared/services/als/als.interface';
import { GenericId } from '@/shared/types/common';

@Injectable()
export class ChallengeRepository
  extends BaseRepository<'challengeModel', Challenge, ChallengeModel>
  implements IChallengeRepository
{
  mapper = ChallengeMapper;
  usesSoftDelete = true;

  constructor(prisma: PrismaService, als: Als) {
    super('challengeModel', prisma, als);
  }

  async listByEvent(eventId: GenericId): Promise<Challenge[]> {
    const challenges = await this.manager().findMany({
      where: { eventId: UniqueEntityID.raw(eventId) },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });

    return challenges.map(this.mapper.toDomain);
  }

  async findByIdAndEvent(id: GenericId, eventId: GenericId): Promise<Challenge | null> {
    const challenge = await this.manager().findFirst({
      where: { id: UniqueEntityID.raw(id), eventId: UniqueEntityID.raw(eventId) },
    });

    return this.mapper.toDomainOrNull(challenge);
  }

  async countByEvent(eventId: GenericId): Promise<number> {
    return this.manager().count({ where: { eventId: UniqueEntityID.raw(eventId) } });
  }

  async countByEventIncludingDeleted(eventId: GenericId): Promise<number> {
    return this.managerIncludingDeleted().count({ where: { eventId: UniqueEntityID.raw(eventId) } });
  }
}
