import { Inject, Injectable } from '@nestjs/common';

import { FindEventByIdDTO } from './dto/findEventById.dto';
import FindEventByIdErrors from './findEventById.error';

import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';

@Injectable()
export class FindEventByIdService {
  constructor(@Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository) {}

  async execute({ id, userId, isAdmin }: FindEventByIdDTO) {
    const event = await this.eventRepo.findCompleteById(id);

    if (!event || (!isAdmin && !event.isOwnedBy(userId))) {
      throw new FindEventByIdErrors.NotFound();
    }

    return event;
  }
}
