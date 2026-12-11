import { Inject, Injectable } from '@nestjs/common';

import CreateChallengeErrors from './createChallenge.error';
import { CreateChallengeDTO } from './dto/createChallenge.dto';

import Challenge from '@/module/event/domain/challenge/challenge';
import { MAX_CHALLENGES_PER_EVENT } from '@/module/event/domain/challenge/challenge.consts';
import {
  IChallengeRepository,
  IChallengeRepositorySymbol,
} from '@/module/event/repositories/challenge.repository.interface';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';

@Injectable()
export class CreateChallengeService {
  constructor(
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IChallengeRepositorySymbol) private readonly challengeRepo: IChallengeRepository,
  ) {}

  async execute(dto: CreateChallengeDTO) {
    const event = await this.eventRepo.findById(dto.eventId);

    if (!event || (!dto.isAdmin && !event.isOwnedBy(dto.userId))) {
      throw new CreateChallengeErrors.EventNotFound();
    }

    const total = await this.challengeRepo.countByEvent(event.id);

    if (total >= MAX_CHALLENGES_PER_EVENT) {
      throw new CreateChallengeErrors.LimitReached();
    }

    const challenge = Challenge.create({ eventId: event.id, title: dto.title });

    return this.challengeRepo.create(challenge);
  }
}
