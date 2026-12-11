import { Inject, Injectable } from '@nestjs/common';

import DisqualifyEventGuestErrors from './disqualifyEventGuest.error';
import { DisqualifyEventGuestDTO } from './dto/disqualifyEventGuest.dto';

import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import {
  IEventGuestRepository,
  IEventGuestRepositorySymbol,
} from '@/module/event/repositories/eventGuest.repository.interface';

@Injectable()
export class DisqualifyEventGuestService {
  constructor(
    @Inject(IEventGuestRepositorySymbol) private readonly eventGuestRepo: IEventGuestRepository,
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
  ) {}

  async execute(dto: DisqualifyEventGuestDTO) {
    const guest = await this.eventGuestRepo.findById(dto.id);

    if (!guest) {
      throw new DisqualifyEventGuestErrors.NotFound();
    }

    const event = await this.eventRepo.findById(guest.eventId);

    if (!event || (!dto.isAdmin && !event.isOwnedBy(dto.userId))) {
      throw new DisqualifyEventGuestErrors.NotFound();
    }

    if (dto.disqualified) {
      guest.disqualify();
    } else {
      guest.requalify();
    }

    return this.eventGuestRepo.update(guest);
  }
}
