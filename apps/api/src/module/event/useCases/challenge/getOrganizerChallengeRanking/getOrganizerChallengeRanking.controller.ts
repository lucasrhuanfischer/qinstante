import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { GetOrganizerChallengeRankingService } from './getOrganizerChallengeRanking.service';

import { OrganizerChallengeRankingDTO } from '@/module/event/dto/challengeRanking.dto';
import User from '@/module/user/domain/user/user';
import { ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/event')
@ApiTags('challenge')
@UseGuards(JwtAuthGuard)
export class GetOrganizerChallengeRankingController {
  constructor(private readonly useCase: GetOrganizerChallengeRankingService) {}

  @Get('/:eventId/challenge-ranking')
  async handle(
    @ValidatedParams('eventId') eventId: string,
    @GetUser() user: User,
  ): Promise<OrganizerChallengeRankingDTO> {
    return this.useCase.execute({
      eventId,
      userId: user.id.toValue(),
      isAdmin: user.type.value === UserTypeEnum.ADMIN,
    });
  }
}
