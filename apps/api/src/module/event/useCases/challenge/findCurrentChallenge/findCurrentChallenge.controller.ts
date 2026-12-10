import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { FindCurrentChallengeService } from './findCurrentChallenge.service';

import Event from '@/module/event/domain/event/event';
import { CurrentChallengeDTO } from '@/module/event/dto/challengeRanking.dto';
import { GetEventSession } from '@/shared/decorators';
import { GetEvent } from '@/shared/decorators/getEvent.decorator';
import { JwtEventAuthGuard } from '@/shared/guards/jwtEventAuth.guard';
import { EventSession } from '@/shared/types/user';

@Controller('/challenge')
@ApiTags('challenge')
@UseGuards(JwtEventAuthGuard)
export class FindCurrentChallengeController {
  constructor(private readonly useCase: FindCurrentChallengeService) {}

  @Get('/current')
  async handle(
    @GetEvent() event: Event,
    @GetEventSession() session: EventSession,
  ): Promise<CurrentChallengeDTO> {
    return this.useCase.execute({ event, guestId: session?.guestId });
  }
}
