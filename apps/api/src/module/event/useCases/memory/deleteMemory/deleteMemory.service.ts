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

@Injectable()
export class DeleteMemoryService {
  constructor(
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
  ) {}

  async execute({ id, userId, isAdmin }: DeleteMemoryDTO) {
    const memory = await this.memoryRepo.findById(id);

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
  }
}
