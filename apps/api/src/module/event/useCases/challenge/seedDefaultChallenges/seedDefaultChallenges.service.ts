import { Inject, Injectable } from '@nestjs/common';

import Challenge from '@/module/event/domain/challenge/challenge';
import { DEFAULT_CHALLENGES } from '@/module/event/domain/challenge/challenge.consts';
import {
  IChallengeRepository,
  IChallengeRepositorySymbol,
} from '@/module/event/repositories/challenge.repository.interface';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { EventTypeEnum } from '@/shared/types/event/event';

export interface SeedDefaultChallengesDTO {
  eventId: UniqueEntityID;
  eventType: EventTypeEnum;
}

@Injectable()
export class SeedDefaultChallengesService {
  constructor(@Inject(IChallengeRepositorySymbol) private readonly challengeRepo: IChallengeRepository) {}

  async execute({ eventId, eventType }: SeedDefaultChallengesDTO): Promise<void> {
    const everHadChallenges = await this.challengeRepo.countByEventIncludingDeleted(eventId);

    if (everHadChallenges > 0) return;

    // One millisecond apart so the organizer's list keeps the order of the default list.
    const base = Date.now();
    const challenges = DEFAULT_CHALLENGES[eventType].map((title, index) =>
      Challenge.create({ eventId, title, createdAt: new Date(base + index) }),
    );

    await this.challengeRepo.createBulk(challenges);
  }
}
