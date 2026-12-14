import { Inject, Injectable } from '@nestjs/common';

import { LookupEventGuestDTO } from './dto/lookupEventGuest.dto';
import { LookupEventGuestResponseDTO } from './dto/lookupEventGuest.response.dto';

import GuestPhone from '@/module/event/domain/eventGuest/guestPhone';
import {
  IEventGuestRepository,
  IEventGuestRepositorySymbol,
} from '@/module/event/repositories/eventGuest.repository.interface';

@Injectable()
export class LookupEventGuestService {
  constructor(@Inject(IEventGuestRepositorySymbol) private readonly eventGuestRepo: IEventGuestRepository) {}

  async execute(dto: LookupEventGuestDTO): Promise<LookupEventGuestResponseDTO> {
    const phone = GuestPhone.create(dto.phone);

    const guest = await this.eventGuestRepo.findByEventAndPhone(dto.eventId, phone.value);

    return { exists: !!guest, name: guest?.name.publicName ?? null };
  }
}
