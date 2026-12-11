import { Inject, Injectable } from '@nestjs/common';

import { ListChallengesDTO } from './dto/listChallenges.dto';
import ListChallengesErrors from './listChallenges.error';

import {
  IChallengeRepository,
  IChallengeRepositorySymbol,
} from '@/module/event/repositories/challenge.repository.interface';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';

@Injectable()
export class ListChallengesService {
  constructor(
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IChallengeRepositorySymbol) private readonly challengeRepo: IChallengeRepository,
  ) {}

  async execute(dto: ListChallengesDTO) {
    const event = await this.eventRepo.findById(dto.eventId);

    if (!event || (!dto.isAdmin && !event.isOwnedBy(dto.userId))) {
      throw new ListChallengesErrors.EventNotFound();
    }

    return this.challengeRepo.listByEvent(event.id);
  }
}
