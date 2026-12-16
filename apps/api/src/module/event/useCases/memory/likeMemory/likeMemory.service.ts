import { Inject, Injectable } from '@nestjs/common';

import { LikeMemoryDTO } from './dto/likeMemory.dto';
import LikeMemoryErrors from './likeMemory.error';

import MemoryLike from '@/module/event/domain/memoryLike/memoryLike';
import { MemoryLikeDTO } from '@/module/event/dto/memoryLike.dto';
import {
  IMemoryRepository,
  IMemoryRepositorySymbol,
} from '@/module/event/repositories/memory.repository.interface';
import {
  IMemoryLikeRepository,
  IMemoryLikeRepositorySymbol,
} from '@/module/event/repositories/memoryLike.repository.interface';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';

@Injectable()
export class LikeMemoryService {
  constructor(
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
    @Inject(IMemoryLikeRepositorySymbol) private readonly memoryLikeRepo: IMemoryLikeRepository,
  ) {}

  async execute({ memoryId, event, guestId }: LikeMemoryDTO): Promise<MemoryLikeDTO> {
    if (!event.likesEnabled) {
      throw new LikeMemoryErrors.LikesDisabled();
    }

    if (!guestId) {
      throw new LikeMemoryErrors.GuestNotIdentified();
    }

    const memory = await this.memoryRepo.findById(memoryId);

    if (!memory || !memory.eventId.equals(event.id) || memory.hidden) {
      throw new LikeMemoryErrors.MemoryNotFound();
    }

    if (memory.isOwnedByGuest(guestId)) {
      throw new LikeMemoryErrors.OwnMemory();
    }

    const added = await this.memoryLikeRepo.add(
      MemoryLike.create({ memoryId: memory.id, guestId: UniqueEntityID.create(guestId) }),
    );

    const likeCount = added ? await this.memoryRepo.incrementLikeCount(memory.id, 1) : memory.likeCount;

    return { id: memory.id.toValue(), likeCount, likedByMe: true };
  }
}
