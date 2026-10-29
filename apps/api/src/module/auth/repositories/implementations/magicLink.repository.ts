import { Injectable } from '@nestjs/common';
import { MagicLinkModel } from '@prisma/client';

import MagicLink from '../../domain/magicLink/magicLink';
import MagicLinkMapper from '../../mappers/magicLink.mapper';
import { IMagicLinkRepository } from '../magicLink.repository.interface';

import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { BaseRepository } from '@/shared/core/infra/prisma/base.repository';
import { PrismaService } from '@/shared/infra/database/prisma/prisma.service';
import { Als } from '@/shared/services/als/als.interface';
import { GenericId } from '@/shared/types/common';

@Injectable()
export class MagicLinkRepository
  extends BaseRepository<'magicLinkModel', MagicLink, MagicLinkModel>
  implements IMagicLinkRepository
{
  mapper = MagicLinkMapper;

  constructor(prisma: PrismaService, als: Als) {
    super('magicLinkModel', prisma, als);
  }

  async findByToken(token: string): Promise<MagicLink | null> {
    const magicLink = await this.manager().findUnique({ where: { token } });

    return this.mapper.toDomainOrNull(magicLink);
  }

  async consumeIfAvailable(id: GenericId, consumedAt: Date): Promise<boolean> {
    // A condição vai no próprio UPDATE: entre duas trocas simultâneas do mesmo token, o Postgres deixa
    // só uma encontrar a linha ainda sem consumed_at.
    const { count } = await this.manager().updateMany({
      where: { id: UniqueEntityID.raw(id), consumedAt: null, expiresAt: { gt: consumedAt } },
      data: { consumedAt },
    });

    return count === 1;
  }
}
