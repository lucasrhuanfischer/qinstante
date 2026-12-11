import { Inject, Injectable } from '@nestjs/common';
import { startOfDay } from 'date-fns';

import {
  IEventGuestRepository,
  IEventGuestRepositorySymbol,
} from '@/module/event/repositories/eventGuest.repository.interface';

@Injectable()
export class AnonymizeExpiredEventGuestsService {
  constructor(@Inject(IEventGuestRepositorySymbol) private readonly eventGuestRepo: IEventGuestRepository) {}

  async execute(now: Date = new Date()): Promise<number> {
    return this.eventGuestRepo.anonymizeExpired(startOfDay(now));
  }
}
