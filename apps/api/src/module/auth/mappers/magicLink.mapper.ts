import { MagicLinkModel } from '@prisma/client';

import MagicLink from '../domain/magicLink/magicLink';

import Mapper from '@/shared/core/domain/Mapper';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';

export interface MagicLinkModelWithRelations extends MagicLinkModel {}

class BaseMagicLinkMapper extends Mapper<MagicLink, MagicLinkModelWithRelations> {
  toDomain(model: MagicLinkModelWithRelations): MagicLink {
    return MagicLink.create(
      {
        userId: new UniqueEntityID(model.userId),
        token: model.token,
        expiresAt: model.expiresAt,
        consumedAt: model.consumedAt,
        createdAt: model.createdAt,
        updatedAt: model.updatedAt,
        deletedAt: model.deletedAt,
      },
      new UniqueEntityID(model.id),
    );
  }

  toPersistence(magicLink: MagicLink): MagicLinkModel {
    return {
      id: magicLink.id.toValue(),
      userId: magicLink.userId.toValue(),
      token: magicLink.token,
      expiresAt: magicLink.expiresAt,
      consumedAt: magicLink.consumedAt ?? null,
      createdAt: magicLink.createdAt,
      updatedAt: magicLink.updatedAt,
      deletedAt: magicLink.deletedAt ?? null,
    };
  }
}

const MagicLinkMapper = new BaseMagicLinkMapper();

export default MagicLinkMapper;
