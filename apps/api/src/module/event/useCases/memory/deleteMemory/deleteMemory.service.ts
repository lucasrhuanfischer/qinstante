import { Inject, Injectable } from '@nestjs/common';

import DeleteMemoryErrors from './deleteMemory.error';
import { DeleteMemoryDTO } from './dto/deleteMemory.dto';

import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import {
  IMemoryRepository,
  IMemoryRepositorySymbol,
} from '@/module/event/repositories/memory.repository.interface';
import { IFileRepository, IFileRepositorySymbol } from '@/module/shared/repositories/file.repository.interface';
import {
  IFileStoreService,
  IFileStoreServiceSymbol,
} from '@/shared/services/fileStore/fileStore.service.interface';

@Injectable()
export class DeleteMemoryService {
  constructor(
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IFileRepositorySymbol) private readonly fileRepo: IFileRepository,
    @Inject(IFileStoreServiceSymbol) private readonly fileStoreService: IFileStoreService,
  ) {}

  async execute({ id, userId, isAdmin }: DeleteMemoryDTO) {
    const memory = await this.memoryRepo.findCompleteById(id);

    if (!memory) {
      throw new DeleteMemoryErrors.MemoryNotFound();
    }

    if (!isAdmin) {
      const event = await this.eventRepo.findById(memory.eventId);

      if (!event || event.userId.toValue() !== userId) {
        throw new DeleteMemoryErrors.MemoryNotFound();
      }
    }

    const deleted = await this.memoryRepo.delete(id);

    if (!deleted) {
      throw new DeleteMemoryErrors.MemoryNotFound();
    }

    if (memory.file) {
      await this.fileRepo.delete(memory.file.id);

      // O arquivo apagado não volta: fica por último para que uma falha no banco não deixe a foto sem arquivo.
      await this.fileStoreService.delete(memory.file.path);
    }
  }
}
