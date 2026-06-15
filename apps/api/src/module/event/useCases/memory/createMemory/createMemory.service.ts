import { Inject, Injectable } from '@nestjs/common';

import CreateMemoryErrors from './createMemory.error';
import { CreateMemoryDTO } from './dto/createMemory.dto';

import IpAddress from '@/module/event/domain/ipAddress';
import Memory from '@/module/event/domain/memory/memory';
import {
  IMemoryRepository,
  IMemoryRepositorySymbol,
} from '@/module/event/repositories/memory.repository.interface';
import { AddFileService } from '@/module/shared/domain/file/services/addFile/addFile.service';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import GenericErrors from '@/shared/core/logic/genericErrors';
import { isEmpty } from '@/shared/core/utils/undefinedHelpers';
import { TRIAL_MEMORY_LIMIT } from '@/shared/utils';

@Injectable()
export class CreateMemoryService {
  constructor(
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
    private readonly addFileService: AddFileService,
  ) {}

  async execute(dto: CreateMemoryDTO) {
    if (isEmpty(dto.image)) {
      throw new GenericErrors.InvalidParam('Nenhuma imagem enviada');
    }

    // Evento trial: aplica o teto de memórias no servidor (defesa em profundidade).
    if (dto.event?.isTrial) {
      const totalMemories = await this.memoryRepo.countByEventId(dto.eventId);

      if (totalMemories >= TRIAL_MEMORY_LIMIT) {
        throw new CreateMemoryErrors.TrialMemoryLimitReached(TRIAL_MEMORY_LIMIT);
      }
    }

    const memory = Memory.create({
      eventId: UniqueEntityID.create(dto.eventId),
      description: dto.description,
      message: dto.message,
      identifier: dto.identifier,
      ipAddress: IpAddress.create(dto.ipAddress),
    });

    const file = await this.addFileService.execute({ file: dto.image, event: dto.event });

    memory.fileId = file.id;

    return this.memoryRepo.create(memory);
  }
}
