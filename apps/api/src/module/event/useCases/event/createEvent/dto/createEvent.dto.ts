import { File } from '@nest-lab/fastify-multer';
import { ApiHideProperty } from '@nestjs/swagger';
import { IsOptional, ValidateIf, Validate } from 'class-validator';

import { MAX_CHALLENGE_PRIZE_LENGTH } from '@/module/event/domain/challenge/challenge.consts';
import {
  ValidatedBoolean,
  ValidatedDateString,
  ValidatedEnum,
  ValidatedMaxLength,
  ValidatedString,
  ValidatedUUID,
} from '@/shared/decorators';
import { ChallengeModeEnum, EventTypeEnum } from '@/shared/types/event/event';

export class CreateEventDTO {
  @ValidatedString('nome')
  name: string;

  @ValidatedString('link de acesso')
  slug: string;

  @IsOptional()
  @ValidatedString('descrição')
  description?: string;

  @IsOptional()
  @ValidatedEnum('tipo de evento', EventTypeEnum)
  type?: EventTypeEnum;

  @ValidatedDateString('data de início')
  startAt: Date;

  @ValidatedDateString('data de término')
  @ValidateIf((o) => o.startAt && o.endAt)
  @Validate(
    (value, args) => {
      const object = args.object as CreateEventDTO;
      if (object.startAt && value) {
        return new Date(value) > new Date(object.startAt);
      }
      return true;
    },
    {
      message: 'A data de término deve ser posterior à data de início',
    },
  )
  endAt: Date;

  @IsOptional()
  @ValidatedBoolean('é para testes')
  isForTesting?: boolean;

  @IsOptional()
  @ValidatedBoolean('criado pelo assistente')
  fromOnboarding?: boolean;

  @IsOptional()
  @ValidatedBoolean('desafios e ranking')
  challengesEnabled?: boolean;

  @IsOptional()
  @ValidatedBoolean('curtidas')
  likesEnabled?: boolean;

  @IsOptional()
  @ValidatedEnum('formato dos desafios', ChallengeModeEnum)
  challengeMode?: ChallengeModeEnum;

  @IsOptional()
  @ValidatedString('prêmio')
  @ValidatedMaxLength('prêmio', MAX_CHALLENGE_PRIZE_LENGTH, {
    message: `O prêmio pode ter no máximo ${MAX_CHALLENGE_PRIZE_LENGTH} caracteres.`,
  })
  challengePrize?: string;

  @IsOptional()
  @ValidatedString('cupom')
  couponCode?: string;

  @IsOptional()
  @ValidatedString('versão dos termos')
  @ValidatedMaxLength('versão dos termos', 20)
  termsVersion?: string;

  @IsOptional()
  @ValidatedUUID('usuário')
  userId?: string;

  @ApiHideProperty()
  isAdmin?: boolean;

  @ApiHideProperty()
  image?: File;
}
