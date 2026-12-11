import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { GetGuestChallengeRankingService } from './getGuestChallengeRanking.service';

import Event from '@/module/event/domain/event/event';
import { GuestChallengeRankingDTO } from '@/module/event/dto/challengeRanking.dto';
import { GetEventSession } from '@/shared/decorators';
import { GetEvent } from '@/shared/decorators/getEvent.decorator';
import { JwtEventAuthGuard } from '@/shared/guards/jwtEventAuth.guard';
import { EventSession } from '@/shared/types/user';

@Controller('/challenge')
@ApiTags('challenge')
@UseGuards(JwtEventAuthGuard)
export class GetGuestChallengeRankingController {
  constructor(private readonly useCase: GetGuestChallengeRankingService) {}

  @Get('/ranking')
  async handle(
    @GetEvent() event: Event,
    @GetEventSession() session: EventSession,
  ): Promise<GuestChallengeRankingDTO> {
    return this.useCase.execute({ event, guestId: session?.guestId });
  }
}
