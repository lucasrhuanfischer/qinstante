import { Inject, Injectable } from '@nestjs/common';

import CountEventGuestsErrors from './countEventGuests.error';
import { CountEventGuestsDTO } from './dto/countEventGuests.dto';

import { EventGuestCountDTO } from '@/module/event/dto/eventGuest.dto';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import {
  IEventGuestRepository,
  IEventGuestRepositorySymbol,
} from '@/module/event/repositories/eventGuest.repository.interface';

@Injectable()
export class CountEventGuestsService {
  constructor(
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IEventGuestRepositorySymbol) private readonly eventGuestRepo: IEventGuestRepository,
  ) {}

  async execute({ eventId, userId, isAdmin }: CountEventGuestsDTO): Promise<EventGuestCountDTO> {
    const event = await this.eventRepo.findById(eventId);

    if (!event || (!isAdmin && !event.isOwnedBy(userId))) {
      throw new CountEventGuestsErrors.EventNotFound();
    }

    return { identified: await this.eventGuestRepo.countByEvent(event.id) };
  }
}
