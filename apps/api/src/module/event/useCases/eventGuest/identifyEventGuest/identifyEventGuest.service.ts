import { Inject, Injectable } from '@nestjs/common';
import { subMinutes } from 'date-fns';

import { IdentifyEventGuestDTO } from './dto/identifyEventGuest.dto';
import IdentifyEventGuestErrors from './identifyEventGuest.error';

import EventGuest from '@/module/event/domain/eventGuest/eventGuest';
import {
  MAX_REENTRY_ATTEMPTS,
  REENTRY_WINDOW_MINUTES,
} from '@/module/event/domain/eventGuest/eventGuest.consts';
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
    if (dto.acceptedTerms !== true) {
      throw new IdentifyEventGuestErrors.ConsentRequired();
    }

    const name = GuestName.create(dto.name);
    const phone = GuestPhone.create(dto.phone);
    const now = new Date();

    let guest = await this.eventGuestRepo.findByEventAndPhone(dto.eventId, phone.value);
    let returning = !!guest;

    if (!guest) {
      guest = await this.eventGuestRepo.createIfAbsent(
        EventGuest.create({ eventId: UniqueEntityID.create(dto.eventId), name, phone, consentedAt: now }),
      );
    }

    if (!guest) {
      guest = await this.eventGuestRepo.findByEventAndPhone(dto.eventId, phone.value);
      returning = true;
    }

    if (returning) {
      await this.validateReentry(guest, name, now);
    }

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

  private async validateReentry(guest: EventGuest, name: GuestName, now: Date) {
    const attempt = await this.eventGuestRepo.reserveReentryAttempt(
      guest.id,
      now,
      subMinutes(now, REENTRY_WINDOW_MINUTES),
    );

    if (attempt > MAX_REENTRY_ATTEMPTS) {
      throw new IdentifyEventGuestErrors.TooManyAttempts();
    }

    if (!guest.name.matches(name)) {
      throw new IdentifyEventGuestErrors.NameMismatch();
    }

    await this.eventGuestRepo.resetReentryAttempts(guest.id);
  }
}
