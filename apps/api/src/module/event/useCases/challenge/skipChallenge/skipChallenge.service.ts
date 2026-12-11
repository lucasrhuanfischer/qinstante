import { Inject, Injectable } from '@nestjs/common';

import { SkipChallengeDTO } from './dto/skipChallenge.dto';
import SkipChallengeErrors from './skipChallenge.error';

import { CurrentChallengeDTO } from '@/module/event/dto/challengeRanking.dto';
import {
  IChallengeRepository,
  IChallengeRepositorySymbol,
} from '@/module/event/repositories/challenge.repository.interface';
import {
  IGuestChallengeQueueRepository,
  IGuestChallengeQueueRepositorySymbol,
} from '@/module/event/repositories/guestChallengeQueue.repository.interface';
import { FindCurrentChallengeService } from '@/module/event/useCases/challenge/findCurrentChallenge/findCurrentChallenge.service';

@Injectable()
export class SkipChallengeService {
  constructor(
    @Inject(IChallengeRepositorySymbol) private readonly challengeRepo: IChallengeRepository,
    @Inject(IGuestChallengeQueueRepositorySymbol) private readonly queueRepo: IGuestChallengeQueueRepository,
    private readonly findCurrentChallenge: FindCurrentChallengeService,
  ) {}

  async execute({ id, event, guestId, now = new Date() }: SkipChallengeDTO): Promise<CurrentChallengeDTO> {
    if (!event.challengesEnabled || event.challengeWindow(now) !== 'active') {
      throw new SkipChallengeErrors.NotActive();
    }

    if (!guestId) {
      throw new SkipChallengeErrors.GuestNotIdentified();
    }

    const challenge = await this.challengeRepo.findByIdAndEvent(id, event.id);

    if (!challenge) {
      throw new SkipChallengeErrors.ChallengeNotFound();
    }

    await this.queueRepo.moveToEnd(guestId, challenge.id);

    return this.findCurrentChallenge.execute({ event, guestId, now });
  }
}
