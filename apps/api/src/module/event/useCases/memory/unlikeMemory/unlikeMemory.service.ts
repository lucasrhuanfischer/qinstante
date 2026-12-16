import { Inject, Injectable } from '@nestjs/common';

import { UnlikeMemoryDTO } from './dto/unlikeMemory.dto';
import UnlikeMemoryErrors from './unlikeMemory.error';

import { MemoryLikeDTO } from '@/module/event/dto/memoryLike.dto';
import {
  IMemoryRepository,
  IMemoryRepositorySymbol,
} from '@/module/event/repositories/memory.repository.interface';
import {
  IMemoryLikeRepository,
  IMemoryLikeRepositorySymbol,
} from '@/module/event/repositories/memoryLike.repository.interface';

@Injectable()
export class UnlikeMemoryService {
  constructor(
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
    @Inject(IMemoryLikeRepositorySymbol) private readonly memoryLikeRepo: IMemoryLikeRepository,
  ) {}

  async execute({ memoryId, event, guestId }: UnlikeMemoryDTO): Promise<MemoryLikeDTO> {
    if (!event.likesEnabled) {
      throw new UnlikeMemoryErrors.LikesDisabled();
    }

    if (!guestId) {
      throw new UnlikeMemoryErrors.GuestNotIdentified();
    }

    const memory = await this.memoryRepo.findById(memoryId);

    if (!memory || !memory.eventId.equals(event.id) || memory.hidden) {
      throw new UnlikeMemoryErrors.MemoryNotFound();
    }

    const removed = await this.memoryLikeRepo.remove(memory.id, guestId);

    const likeCount = removed ? await this.memoryRepo.incrementLikeCount(memory.id, -1) : memory.likeCount;

    return { id: memory.id.toValue(), likeCount, likedByMe: false };
  }
}
