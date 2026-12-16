import { MemoryLikeModel } from '@prisma/client';

import MemoryLike from '../domain/memoryLike/memoryLike';

import Mapper from '@/shared/core/domain/Mapper';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';

class BaseMemoryLikeMapper extends Mapper<MemoryLike, MemoryLikeModel> {
  toDomain(like: MemoryLikeModel): MemoryLike {
    return MemoryLike.create(
      {
        memoryId: new UniqueEntityID(like.memoryId),
        guestId: new UniqueEntityID(like.guestId),
        createdAt: like.createdAt,
        updatedAt: like.updatedAt,
        deletedAt: like.deletedAt,
      },
      new UniqueEntityID(like.id),
    );
  }

  toPersistence(like: MemoryLike): MemoryLikeModel {
    return {
      id: like.id.toValue(),
      memoryId: like.memoryId.toValue(),
      guestId: like.guestId.toValue(),
      createdAt: like.createdAt,
      updatedAt: like.updatedAt,
      deletedAt: like.deletedAt,
    };
  }
}

const MemoryLikeMapper = new BaseMemoryLikeMapper();

export default MemoryLikeMapper;
