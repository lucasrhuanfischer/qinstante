import { Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { SkipChallengeService } from './skipChallenge.service';

import Event from '@/module/event/domain/event/event';
import { CurrentChallengeDTO } from '@/module/event/dto/challengeRanking.dto';
import { GetEventSession, ValidatedParams } from '@/shared/decorators';
import { GetEvent } from '@/shared/decorators/getEvent.decorator';
import { EventEndAtGuard } from '@/shared/guards/eventEndAt.guard';
import { JwtEventAuthGuard } from '@/shared/guards/jwtEventAuth.guard';
import { EventSession } from '@/shared/types/user';

@Controller('/challenge')
@ApiTags('challenge')
@UseGuards(JwtEventAuthGuard, EventEndAtGuard)
export class SkipChallengeController {
  constructor(private readonly useCase: SkipChallengeService) {}

  @Post('/:id/skip')
  @HttpCode(HttpStatus.OK)
  async handle(
    @ValidatedParams('id') id: string,
    @GetEvent() event: Event,
    @GetEventSession() session: EventSession,
  ): Promise<CurrentChallengeDTO> {
    return this.useCase.execute({ id, event, guestId: session?.guestId });
  }
}
