import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { EventSession, ITokenPayloadEvent, JWT_EVENT_STRATEGY } from '../types/user';

import Event from '@/module/event/domain/event/event';
import { ValidateEventAccess } from '@/module/event/domain/event/services/validateEventAccess/validateEventAccess.service';

@Injectable()
export class JwtEventStrategy extends PassportStrategy(Strategy, JWT_EVENT_STRATEGY) {
  constructor(
    private readonly validateEventAccess: ValidateEventAccess,
    protected readonly config: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromHeader('event-token'), // event-token: <token>
      secretOrKey: config.getOrThrow('jwt.eventSecret'),
      passReqToCallback: true,
    });
  }

  async validate(request: { eventSession?: EventSession }, payload: ITokenPayloadEvent): Promise<Event> {
    request.eventSession = {
      accessId: payload.tokenId,
      accessType: payload.type,
      guestId: payload.guestId ?? null,
    };

    return this.validateEventAccess.execute(payload.sub);
  }
}
