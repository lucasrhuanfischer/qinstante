import { Inject, Injectable } from '@nestjs/common';

import { UpdateBulkMemoryDTO } from './dto/updateBulkMemory.dto';
import UpdateBulkMemoryErrors from './updateBulkMemory.error';

import { UpdateMemoryService } from '../updateMemory/updateMemory.service';

import Memory from '@/module/event/domain/memory/memory';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import {
  IMemoryRepository,
  IMemoryRepositorySymbol,
} from '@/module/event/repositories/memory.repository.interface';
import { RawID } from '@/shared/types';

const LIMIT_MEMORY_IDS_TO_UPDATE = 30;

@Injectable()
export class UpdateBulkMemoryService {
  constructor(
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    private readonly updateMemory: UpdateMemoryService,
  ) {}

  async execute({ memories, userId, isAdmin }: UpdateBulkMemoryDTO) {
    if (memories.length > LIMIT_MEMORY_IDS_TO_UPDATE) {
      throw new UpdateBulkMemoryErrors.MaxMemoryIdsToUpdateExceeded(LIMIT_MEMORY_IDS_TO_UPDATE);
    }

    const ids = [...new Set(memories.map(({ id }) => id))];
    const foundMemories = await this.memoryRepo.findAllByIds(ids);

    if (foundMemories.length !== ids.length) {
      throw new UpdateBulkMemoryErrors.MemoriesNotFound();
    }

    // Every memory is checked before the first update because a replaced file in storage is not rolled back.
    if (!isAdmin && !(await this.ownsAllEvents(foundMemories, userId))) {
      throw new UpdateBulkMemoryErrors.MemoriesNotFound();
    }

    const updatedIds: RawID[] = [];

    for (const memory of memories) {
      const updatedId = await this.updateMemory.execute({ ...memory, userId, isAdmin });
      updatedIds.push(updatedId);
    }

    return updatedIds;
  }

  private async ownsAllEvents(memories: Memory[], userId?: string): Promise<boolean> {
    const eventIds = [...new Set(memories.map(({ eventId }) => eventId.toValue()))];
    const events = await this.eventRepo.findByIds(eventIds);

    return events.length === eventIds.length && events.every((event) => event.isOwnedBy(userId));
  }
}
