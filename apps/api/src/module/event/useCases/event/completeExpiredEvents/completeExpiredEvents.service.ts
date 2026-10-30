import { Inject, Injectable } from '@nestjs/common';
import { startOfDay } from 'date-fns';

import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';

@Injectable()
export class CompleteExpiredEventsService {
  constructor(@Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository) {}

  async execute(now: Date = new Date()): Promise<number> {
    return this.eventRepo.completeExpired(startOfDay(now));
  }
}
