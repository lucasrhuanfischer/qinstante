import { Inject, Injectable } from '@nestjs/common';

import DeleteEventErrors from './deleteEvent.error';
import { DeleteEventDTO } from './dto/deleteEvent.dto';

import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import { EventStatusEnum } from '@/shared/types/event/event';

@Injectable()
export class DeleteEventService {
  constructor(@Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository) {}

  async execute({ id, userId, isAdmin }: DeleteEventDTO) {
    const event = await this.eventRepo.findById(id);

    if (!event || (!isAdmin && !event.isOwnedBy(userId))) {
      throw new DeleteEventErrors.NotFoundError();
    }

    if (event.status.value === EventStatusEnum.IN_PROGRESS) {
      throw new DeleteEventErrors.EventInProgressError();
    }

    await this.eventRepo.delete(id);
  }
}
