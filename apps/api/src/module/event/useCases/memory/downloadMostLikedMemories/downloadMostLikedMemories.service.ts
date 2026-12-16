import { Inject, Injectable } from '@nestjs/common';

import DownloadMostLikedMemoriesErrors from './downloadMostLikedMemories.error';
import { DownloadMostLikedMemoriesDTO } from './dto/downloadMostLikedMemories.dto';

import Memory from '@/module/event/domain/memory/memory';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import {
  IMemoryRepository,
  IMemoryRepositorySymbol,
} from '@/module/event/repositories/memory.repository.interface';
import {
  DownloadMemoriesResult,
  DownloadMemoriesService,
  MAX_MEMORY_IDS_TO_DOWNLOAD,
} from '@/module/event/useCases/memory/downloadMemories/downloadMemories.service';
import { filledArray } from '@/shared/core/utils/undefinedHelpers';

const MOST_LIKED_ZIP_FILENAME = 'mais-curtidas.zip';

const rankedEntryName = (memory: Memory, index: number) =>
  `${String(index + 1).padStart(2, '0')}_${memory.file.name}`;

@Injectable()
export class DownloadMostLikedMemoriesService {
  constructor(
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
    private readonly downloadMemoriesService: DownloadMemoriesService,
  ) {}

  async execute(dto: DownloadMostLikedMemoriesDTO): Promise<DownloadMemoriesResult> {
    const { eventId, userId, isAdmin } = dto;

    const event = await this.eventRepo.findById(eventId);

    if (!event || (!isAdmin && !event.isOwnedBy(userId))) {
      throw new DownloadMostLikedMemoriesErrors.EventNotFound();
    }

    if (!event.likesEnabled) {
      throw new DownloadMostLikedMemoriesErrors.LikesDisabled();
    }

    const memories = await this.memoryRepo.listMostLiked(event.id, MAX_MEMORY_IDS_TO_DOWNLOAD);

    if (!filledArray(memories)) {
      throw new DownloadMostLikedMemoriesErrors.NoLikedMemories();
    }

    return this.downloadMemoriesService.handleMultipleMemories(memories, dto, {
      filename: MOST_LIKED_ZIP_FILENAME,
      entryName: rankedEntryName,
    });
  }
}
