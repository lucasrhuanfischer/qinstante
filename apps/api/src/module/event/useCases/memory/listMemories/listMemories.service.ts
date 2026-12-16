import { Inject, Injectable } from '@nestjs/common';

import { ListMemoriesDTO } from './dto/listMemories.dto';
import ListMemoriesErrors from './listMemories.error';

import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import {
  IMemoryRepository,
  IMemoryRepositorySymbol,
} from '@/module/event/repositories/memory.repository.interface';
import {
  IMemoryLikeRepository,
  IMemoryLikeRepositorySymbol,
} from '@/module/event/repositories/memoryLike.repository.interface';
import { filledArray } from '@/shared/core/utils/undefinedHelpers';

@Injectable()
export class ListMemoriesService {
  constructor(
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IMemoryLikeRepositorySymbol) private readonly memoryLikeRepo: IMemoryLikeRepository,
  ) {}

  async execute({ eventId, userId, isAdmin, guestEventId, guestId, mine, ...params }: ListMemoriesDTO) {
    if (guestEventId) {
      if (guestEventId !== eventId) {
        throw new ListMemoriesErrors.EventNotFound();
      }

      if (mine && !guestId) {
        throw new ListMemoriesErrors.GuestNotIdentified();
      }

      const page = await this.memoryRepo.listWithFiles(eventId, {
        ...params,
        hidden: false,
        ...(mine && { guestId }),
      });

      const likedMemoryIds =
        guestId && filledArray(page.data)
          ? await this.memoryLikeRepo.findLikedMemoryIds(
              guestId,
              page.data.map((memory) => memory.id),
            )
          : [];

      return { ...page, likedMemoryIds };
    }

    if (!isAdmin) {
      const event = await this.eventRepo.findById(eventId);

      if (!event?.isOwnedBy(userId)) {
        throw new ListMemoriesErrors.EventNotFound();
      }
    }

    const page = await this.memoryRepo.listWithFiles(eventId, params);

    return { ...page, likedMemoryIds: [] as string[] };
  }
}
