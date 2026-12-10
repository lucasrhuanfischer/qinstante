import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { ListChallengesService } from './listChallenges.service';

import { ChallengeDTO } from '@/module/event/dto/challenge.dto';
import ChallengeMapper from '@/module/event/mappers/challenge.mapper';
import User from '@/module/user/domain/user/user';
import { ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/event')
@ApiTags('challenge')
@UseGuards(JwtAuthGuard)
export class ListChallengesController {
  constructor(private readonly useCase: ListChallengesService) {}

  @Get('/:eventId/challenge')
  async handle(@ValidatedParams('eventId') eventId: string, @GetUser() user: User): Promise<ChallengeDTO[]> {
    const challenges = await this.useCase.execute({
      eventId,
      userId: user.id.toValue(),
      isAdmin: user.type.value === UserTypeEnum.ADMIN,
    });

    return challenges.map((challenge) => ChallengeMapper.toDTO(challenge));
  }
}
