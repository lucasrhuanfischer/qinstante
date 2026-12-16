import { Inject, Injectable } from '@nestjs/common';
import * as archiver from 'archiver';

import { Readable } from 'stream';

import DownloadMemoriesErrors from './downloadMemories.error';
import { DownloadMemoriesDTO } from './dto/downloadMemories.dto';

import Memory from '@/module/event/domain/memory/memory';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import {
  IMemoryRepository,
  IMemoryRepositorySymbol,
} from '@/module/event/repositories/memory.repository.interface';
import { RegisterLogService } from '@/module/shared/domain/log/service/registerLog/registerLog.service';
import { filledArray } from '@/shared/core/utils/undefinedHelpers';
import {
  IFileStoreService,
  IFileStoreServiceSymbol,
} from '@/shared/services/fileStore/fileStore.service.interface';

export const MAX_MEMORY_IDS_TO_DOWNLOAD = 25;

const EXTENSION_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  pdf: 'application/pdf',
};

function getContentTypeFromFilename(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  return (ext && EXTENSION_TO_MIME[ext]) || 'application/octet-stream';
}

export interface DownloadMemoriesResult {
  stream: Readable;
  contentType: string;
  filename: string;
}

export interface ZipMemoriesOptions {
  filename?: string;
  entryName?: (memory: Memory, index: number) => string;
}

const defaultEntryName = (memory: Memory) => `${memory.id.toValue()}_${memory.file.name}`;

@Injectable()
export class DownloadMemoriesService {
  constructor(
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IFileStoreServiceSymbol) private readonly fileStoreService: IFileStoreService,
    private readonly registerLogService: RegisterLogService,
  ) {}

  async execute(dto: DownloadMemoriesDTO): Promise<DownloadMemoriesResult> {
    const { memoryIds } = dto;

    if (memoryIds.length > MAX_MEMORY_IDS_TO_DOWNLOAD) {
      throw new DownloadMemoriesErrors.MaxMemoryIdsToDownloadExceeded(MAX_MEMORY_IDS_TO_DOWNLOAD);
    }

    const memories = await this.memoryRepo.findAllForDownload(memoryIds);

    if (!filledArray(memories)) {
      throw new DownloadMemoriesErrors.MemoriesNotFound();
    }

    await this.assertCanDownload(memories, dto);

    if (memories.length === 1) {
      return this.handleUniqueMemory(memories[0]);
    }

    return this.handleMultipleMemories(memories, dto);
  }

  private async assertCanDownload(memories: Memory[], { userId, isAdmin, guestEventId }: DownloadMemoriesDTO) {
    if (guestEventId) {
      const allVisibleFromGuestEvent = memories.every(
        (memory) => memory.eventId.toValue() === guestEventId && !memory.hidden,
      );

      if (!allVisibleFromGuestEvent) {
        throw new DownloadMemoriesErrors.MemoryNotFound();
      }

      return;
    }

    if (isAdmin) {
      return;
    }

    const eventIds = [...new Set(memories.map(({ eventId }) => eventId.toValue()))];
    const events = await this.eventRepo.findByIds(eventIds);
    const ownsAll = events.length === eventIds.length && events.every((event) => event.isOwnedBy(userId));

    if (!ownsAll) {
      throw new DownloadMemoriesErrors.MemoryNotFound();
    }
  }

  async handleUniqueMemory(memory: Memory): Promise<DownloadMemoriesResult> {
    if (!memory.file) {
      throw new DownloadMemoriesErrors.NoFilesToDownload();
    }

    const fileStream = await this.fileStoreService.getFile(memory.file.path);

    if (!fileStream) {
      throw new DownloadMemoriesErrors.NoFilesToDownload();
    }

    return {
      stream: fileStream,
      contentType: getContentTypeFromFilename(memory.file.name),
      filename: memory.file.name,
    };
  }

  async handleMultipleMemories(
    memories: Memory[],
    payload: object,
    { filename = 'memories.zip', entryName = defaultEntryName }: ZipMemoriesOptions = {},
  ): Promise<DownloadMemoriesResult> {
    const archive = archiver('zip', { zlib: { level: 9 } });

    let filesAdded = 0;

    for (const [index, memory] of memories.entries()) {
      if (!memory.file) {
        continue;
      }

      try {
        const fileStream = await this.fileStoreService.getFile(memory.file.path);

        if (!fileStream) {
          continue;
        }

        archive.append(fileStream, { name: entryName(memory, index) });
        filesAdded++;
      } catch (error) {
        // Log error but continue with other files
        const customMessage = `Error downloading file for memory ${memory.id.toValue()}:`;
        await this.registerLogService.execute({ error, payload: { ...payload }, customMessage });
      }
    }

    if (filesAdded === 0) {
      throw new DownloadMemoriesErrors.NoFilesToDownload();
    }

    archive.finalize();

    return {
      stream: archive,
      contentType: 'application/zip',
      filename,
    };
  }
}
