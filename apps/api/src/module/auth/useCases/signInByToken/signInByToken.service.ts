import { Inject, Injectable } from '@nestjs/common';
import { isAfter } from 'date-fns';

import { SignInByTokenDTO } from './dto/signInByToken.dto';
import SignInByTokenErrors from './signInByToken.error';

import { ValidateEventAccess } from '@/module/event/domain/event/services/validateEventAccess/validateEventAccess.service';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import { IEventAccessRepository } from '@/module/event/repositories/eventAccess.repository.interface';
import { IEventAccessRepositorySymbol } from '@/module/event/repositories/eventAccess.repository.interface';
import { IJwtService, IJwtServiceSymbol } from '@/shared/services/jwt/jwt.interface';

@Injectable()
export class SignInByTokenService {
  constructor(
    @Inject(IEventAccessRepositorySymbol) private readonly eventAccessRepo: IEventAccessRepository,
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IJwtServiceSymbol) private readonly jwtService: IJwtService,
    private readonly validateEventAccess: ValidateEventAccess,
  ) {}

  async execute(dto: SignInByTokenDTO) {
    const eventAccess = await this.eventAccessRepo.findById(dto.token);

    if (!eventAccess) {
      throw new SignInByTokenErrors.InvalidToken();
    }

    // Trial: erro específico quando a janela de acesso de 7 dias já passou.
    const trialEvent = await this.eventRepo.findById(eventAccess.eventId.toValue());

    if (trialEvent?.isTrial && isAfter(new Date(), trialEvent.availableUntil)) {
      throw new SignInByTokenErrors.TrialAccessExpired();
    }

    const event = await this.validateEventAccess.execute(eventAccess.eventId.toValue());

    if (!event) {
      throw new SignInByTokenErrors.InvalidToken();
    }

    const token = await this.jwtService.generateEventToken({
      id: event.id?.toValue(),
      tokenId: eventAccess.id.toValue(),
      slug: event.slug?.value,
      type: eventAccess.type?.value,
      expiresAt: event.availableUntil?.getTime(),
    });

    return { event, token };
  }
}
