import { Inject, Injectable } from '@nestjs/common';

import { UpdateChallengePrizeDTO } from './dto/updateChallengePrize.dto';
import UpdateChallengePrizeErrors from './updateChallengePrize.error';

import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';

@Injectable()
export class UpdateChallengePrizeService {
  constructor(@Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository) {}

  async execute(dto: UpdateChallengePrizeDTO) {
    const event = await this.eventRepo.findById(dto.eventId);

    if (!event || (!dto.isAdmin && !event.isOwnedBy(dto.userId))) {
      throw new UpdateChallengePrizeErrors.EventNotFound();
    }

    event.challengePrize = dto.prize || null;

    return this.eventRepo.update(event);
  }
}
