import { Inject, Injectable } from '@nestjs/common';

import { FindMemoryByIdInputDTO } from './dto/findMemoryById.dto';
import FindMemoryByIdErrors from './findMemoryById.error';

import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import {
  IMemoryRepository,
  IMemoryRepositorySymbol,
} from '@/module/event/repositories/memory.repository.interface';

@Injectable()
export class FindMemoryByIdService {
  constructor(
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
  ) {}

  async execute({ id, userId, isAdmin }: FindMemoryByIdInputDTO) {
    const memory = await this.memoryRepo.findCompleteById(id);

    if (!memory) {
      throw new FindMemoryByIdErrors.MemoryNotFound();
    }

    if (!isAdmin) {
      const event = await this.eventRepo.findById(memory.eventId);

      if (!event?.isOwnedBy(userId)) {
        throw new FindMemoryByIdErrors.MemoryNotFound();
      }
    }

    return memory;
  }
}
