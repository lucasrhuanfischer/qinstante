import { Inject, Injectable } from '@nestjs/common';

import DeleteChallengeErrors from './deleteChallenge.error';
import { DeleteChallengeDTO } from './dto/deleteChallenge.dto';

import {
  IChallengeRepository,
  IChallengeRepositorySymbol,
} from '@/module/event/repositories/challenge.repository.interface';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';

@Injectable()
export class DeleteChallengeService {
  constructor(
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IChallengeRepositorySymbol) private readonly challengeRepo: IChallengeRepository,
  ) {}

  async execute(dto: DeleteChallengeDTO): Promise<void> {
    const event = await this.eventRepo.findById(dto.eventId);

    if (!event || (!dto.isAdmin && !event.isOwnedBy(dto.userId))) {
      throw new DeleteChallengeErrors.EventNotFound();
    }

    const challenge = await this.challengeRepo.findByIdAndEvent(dto.id, event.id);

    if (!challenge) {
      throw new DeleteChallengeErrors.ChallengeNotFound();
    }

    await this.challengeRepo.delete(challenge.id);
  }
}
