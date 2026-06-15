import { Injectable } from '@nestjs/common';
import { MagicLinkModel } from '@prisma/client';

import MagicLink from '../../domain/magicLink/magicLink';
import MagicLinkMapper from '../../mappers/magicLink.mapper';
import { IMagicLinkRepository } from '../magicLink.repository.interface';

import { BaseRepository } from '@/shared/core/infra/prisma/base.repository';
import { PrismaService } from '@/shared/infra/database/prisma/prisma.service';
import { Als } from '@/shared/services/als/als.interface';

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
}
