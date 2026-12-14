import { Inject, Injectable } from '@nestjs/common';

import { CreateMemoryDTO } from './dto/createMemory.dto';

import IpAddress from '@/module/event/domain/ipAddress';
import Memory from '@/module/event/domain/memory/memory';
import {
  IChallengeRepository,
  IChallengeRepositorySymbol,
} from '@/module/event/repositories/challenge.repository.interface';
import {
  IMemoryRepository,
  IMemoryRepositorySymbol,
} from '@/module/event/repositories/memory.repository.interface';
import { AddFileService } from '@/module/shared/domain/file/services/addFile/addFile.service';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';
import GenericErrors from '@/shared/core/logic/genericErrors';
import { isEmpty } from '@/shared/core/utils/undefinedHelpers';

@Injectable()
export class CreateMemoryService {
  constructor(
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
    @Inject(IChallengeRepositorySymbol) private readonly challengeRepo: IChallengeRepository,
    @Inject(ITransactionManagerSymbol) private readonly transactionManager: ITransactionManager,
    private readonly addFileService: AddFileService,
  ) {}

  async execute(dto: CreateMemoryDTO) {
    if (isEmpty(dto.image)) {
      throw new GenericErrors.InvalidParam('Nenhuma imagem enviada');
    }

    const memory = Memory.create({
      eventId: UniqueEntityID.create(dto.eventId),
      description: dto.description,
      message: dto.message,
      identifier: dto.identifier,
      ipAddress: IpAddress.create(dto.ipAddress),
      guestId: UniqueEntityID.createOrUndefined(dto.guestId),
      challengeId: await this.resolveChallengeId(dto, new Date()),
    });

    // The upload runs outside the transaction: on a slow network it can take a while, and an open transaction
    // would hold a database connection the whole time, starving the pool when many guests send at once.
    const uploaded = await this.addFileService.upload({ file: dto.image, event: dto.event });

    return this.transactionManager.run(async () => {
      const file = await this.addFileService.save(uploaded);

      memory.fileId = file.id;

      return this.memoryRepo.create(memory);
    });
  }

  // The photo is the guest's main action and has already crossed a slow network, so a challenge that no
  // longer counts (removed, turned off, out of the event window, anonymous guest) saves it without the link.
  private async resolveChallengeId(dto: CreateMemoryDTO, now: Date): Promise<UniqueEntityID | undefined> {
    if (!dto.challengeId || !dto.guestId || !dto.event?.challengesEnabled) return undefined;
    if (dto.event.challengeWindow(now) !== 'active') return undefined;

    const challenge = await this.challengeRepo.findByIdAndEvent(dto.challengeId, dto.eventId);

    return challenge?.id;
  }
}
