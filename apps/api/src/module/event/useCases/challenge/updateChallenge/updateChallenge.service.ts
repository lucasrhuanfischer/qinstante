import { Inject, Injectable } from '@nestjs/common';

import { UpdateChallengeDTO } from './dto/updateChallenge.dto';
import UpdateChallengeErrors from './updateChallenge.error';

import {
  IChallengeRepository,
  IChallengeRepositorySymbol,
} from '@/module/event/repositories/challenge.repository.interface';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';

@Injectable()
export class UpdateChallengeService {
  constructor(
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IChallengeRepositorySymbol) private readonly challengeRepo: IChallengeRepository,
  ) {}

  async execute(dto: UpdateChallengeDTO) {
    const event = await this.eventRepo.findById(dto.eventId);

    if (!event || (!dto.isAdmin && !event.isOwnedBy(dto.userId))) {
      throw new UpdateChallengeErrors.EventNotFound();
    }

    const challenge = await this.challengeRepo.findByIdAndEvent(dto.id, event.id);

    if (!challenge) {
      throw new UpdateChallengeErrors.ChallengeNotFound();
    }

    challenge.rename(dto.title);

    return this.challengeRepo.update(challenge);
  }
}
