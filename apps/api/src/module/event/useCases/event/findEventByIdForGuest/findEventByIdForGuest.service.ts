import { Inject, Injectable } from '@nestjs/common';

import { FindEventByIdForGuestDTO } from './dto/findEventByIdForGuest.dto';
import FindEventByIdForGuestErrors from './findEventByIdForGuest.error';

import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';

@Injectable()
export class FindEventByIdForGuestService {
  constructor(@Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository) {}

  async execute({ id, guestEventId }: FindEventByIdForGuestDTO) {
    if (!guestEventId || id !== guestEventId) {
      throw new FindEventByIdForGuestErrors.NotFound();
    }

    const event = await this.eventRepo.findCompleteById(id);

    if (!event) {
      throw new FindEventByIdForGuestErrors.NotFound();
    }

    return event;
  }
}
