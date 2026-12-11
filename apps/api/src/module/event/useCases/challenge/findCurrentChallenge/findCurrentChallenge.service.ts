import { Inject, Injectable } from '@nestjs/common';

import { FindCurrentChallengeDTO } from './dto/findCurrentChallenge.dto';

import Challenge from '@/module/event/domain/challenge/challenge';
import GuestChallengeQueueItem from '@/module/event/domain/challenge/guestChallengeQueueItem';
import { shuffle } from '@/module/event/domain/challenge/services/shuffle';
import { CurrentChallengeDTO } from '@/module/event/dto/challengeRanking.dto';
import {
  IChallengeRepository,
  IChallengeRepositorySymbol,
} from '@/module/event/repositories/challenge.repository.interface';
import {
  IGuestChallengeQueueRepository,
  IGuestChallengeQueueRepositorySymbol,
} from '@/module/event/repositories/guestChallengeQueue.repository.interface';
import {
  IMemoryRepository,
  IMemoryRepositorySymbol,
} from '@/module/event/repositories/memory.repository.interface';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';

@Injectable()
export class FindCurrentChallengeService {
  constructor(
    @Inject(IChallengeRepositorySymbol) private readonly challengeRepo: IChallengeRepository,
    @Inject(IGuestChallengeQueueRepositorySymbol) private readonly queueRepo: IGuestChallengeQueueRepository,
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
  ) {}

  async execute({ event, guestId, now = new Date() }: FindCurrentChallengeDTO): Promise<CurrentChallengeDTO> {
    const state = event.challengeWindow(now);
    const base = { enabled: event.challengesEnabled, state, startAt: event.startAt, identified: !!guestId };

    if (!event.challengesEnabled) {
      return { ...base, challenge: null, completed: 0, total: 0 };
    }

    const challenges = await this.challengeRepo.listByEvent(event.id);
    const activeIds = new Set(challenges.map((challenge) => challenge.id.toValue()));

    if (!guestId) {
      return { ...base, challenge: null, completed: 0, total: challenges.length };
    }

    const done = new Set(await this.memoryRepo.findCompletedChallengeIds(guestId));
    const completed = [...done].filter((id) => activeIds.has(id)).length;

    if (state !== 'active') {
      return { ...base, challenge: null, completed, total: challenges.length };
    }

    const queue = await this.enqueueMissingChallenges(guestId, challenges);
    const byId = new Map(challenges.map((challenge) => [challenge.id.toValue(), challenge]));

    const next = queue
      .map((item) => byId.get(item.challengeId.toValue()))
      .find((challenge) => challenge && !done.has(challenge.id.toValue()));

    return {
      ...base,
      challenge: next ? { id: next.id.toValue(), title: next.title } : null,
      completed,
      total: challenges.length,
    };
  }

  private async enqueueMissingChallenges(
    guestId: string,
    challenges: Challenge[],
  ): Promise<GuestChallengeQueueItem[]> {
    const queue = await this.queueRepo.listByGuest(guestId);
    const queued = new Set(queue.map((item) => item.challengeId.toValue()));
    const missing = challenges.filter((challenge) => !queued.has(challenge.id.toValue()));

    if (missing.length === 0) return queue;

    const start = queue.length === 0 ? 0 : Math.max(...queue.map((item) => item.position)) + 1;
    const guest = UniqueEntityID.create(guestId);

    const appended = shuffle(missing).map((challenge, index) =>
      GuestChallengeQueueItem.create({ guestId: guest, challengeId: challenge.id, position: start + index }),
    );

    await this.queueRepo.appendMany(appended);

    return this.queueRepo.listByGuest(guestId);
  }
}
