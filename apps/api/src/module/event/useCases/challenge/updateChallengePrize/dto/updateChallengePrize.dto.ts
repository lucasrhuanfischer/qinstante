import { ApiHideProperty } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';

import { MAX_CHALLENGE_PRIZE_LENGTH } from '@/module/event/domain/challenge/challenge.consts';
import { ValidatedMaxLength, ValidatedString } from '@/shared/decorators';

export class UpdateChallengePrizeDTO {
  @IsOptional()
  @ValidatedString('prêmio')
  @ValidatedMaxLength('prêmio', MAX_CHALLENGE_PRIZE_LENGTH, {
    message: `O prêmio pode ter no máximo ${MAX_CHALLENGE_PRIZE_LENGTH} caracteres.`,
  })
  prize?: string | null;

  @ApiHideProperty()
  eventId: string;

  @ApiHideProperty()
  userId: string;

  @ApiHideProperty()
  isAdmin: boolean;
}
