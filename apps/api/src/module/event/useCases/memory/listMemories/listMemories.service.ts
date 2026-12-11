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

@Injectable()
export class ListMemoriesService {
  constructor(
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
  ) {}

  async execute({ eventId, userId, isAdmin, guestEventId, guestId, mine, ...params }: ListMemoriesDTO) {
    if (guestEventId) {
      if (guestEventId !== eventId) {
        throw new ListMemoriesErrors.EventNotFound();
      }

      if (mine && !guestId) {
        throw new ListMemoriesErrors.GuestNotIdentified();
      }

      return this.memoryRepo.listWithFiles(eventId, { ...params, hidden: false, ...(mine && { guestId }) });
    }

    if (!isAdmin) {
      const event = await this.eventRepo.findById(eventId);

      if (!event?.isOwnedBy(userId)) {
        throw new ListMemoriesErrors.EventNotFound();
      }
    }

    return this.memoryRepo.listWithFiles(eventId, params);
  }
}
