import { Inject, Injectable } from '@nestjs/common';

import { IdentifyEventGuestDTO } from './dto/identifyEventGuest.dto';
import IdentifyEventGuestErrors from './identifyEventGuest.error';

import EventGuest from '@/module/event/domain/eventGuest/eventGuest';
import GuestName from '@/module/event/domain/eventGuest/guestName';
import GuestPhone from '@/module/event/domain/eventGuest/guestPhone';
import {
  IEventGuestRepository,
  IEventGuestRepositorySymbol,
} from '@/module/event/repositories/eventGuest.repository.interface';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { IJwtService, IJwtServiceSymbol } from '@/shared/services/jwt/jwt.interface';

@Injectable()
export class IdentifyEventGuestService {
  constructor(
    @Inject(IEventGuestRepositorySymbol) private readonly eventGuestRepo: IEventGuestRepository,
    @Inject(IJwtServiceSymbol) private readonly jwtService: IJwtService,
  ) {}

  async execute(dto: IdentifyEventGuestDTO) {
    const phone = GuestPhone.create(dto.phone);

    const existing = await this.eventGuestRepo.findByEventAndPhone(dto.eventId, phone.value);

    if (existing) {
      return this.signIn(dto, existing, true);
    }

    if (dto.acceptedTerms !== true) {
      throw new IdentifyEventGuestErrors.ConsentRequired();
    }

    const name = GuestName.create(dto.name);

    const created = await this.eventGuestRepo.createIfAbsent(
      EventGuest.create({ eventId: UniqueEntityID.create(dto.eventId), name, phone, consentedAt: new Date() }),
    );

    if (created) {
      return this.signIn(dto, created, false);
    }

    const concurrent = await this.eventGuestRepo.findByEventAndPhone(dto.eventId, phone.value);

    return this.signIn(dto, concurrent, true);
  }

  private async signIn(dto: IdentifyEventGuestDTO, guest: EventGuest, returning: boolean) {
    const token = await this.jwtService.generateEventToken({
      id: dto.eventId,
      tokenId: dto.session.accessId,
      type: dto.session.accessType,
      slug: dto.event?.slug?.value,
      expiresAt: dto.event?.availableUntil?.getTime(),
      guestId: guest.id.toValue(),
    });

    return { guest, token, returning };
  }
}
