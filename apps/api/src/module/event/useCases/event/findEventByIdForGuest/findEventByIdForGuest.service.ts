import { Inject, Injectable } from '@nestjs/common';
import { isAfter } from 'date-fns';

import FindEventByIdForGuestErrors from './findEventByIdForGuest.error';

import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import GenericErrors from '@/shared/core/logic/genericErrors';

@Injectable()
export class FindEventByIdForGuestService {
  constructor(@Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository) {}

  async execute(id: string) {
    const event = await this.eventRepo.findCompleteById(id);

    if (!event) {
      throw new GenericErrors.NotFound(`Evento não encontrado`);
    }

    // Trial: nega leitura de convidado após a janela de acesso (defesa em profundidade).
    if (event.isTrial && isAfter(new Date(), event.availableUntil)) {
      throw new FindEventByIdForGuestErrors.TrialAccessExpired();
    }

    return event;
  }
}
