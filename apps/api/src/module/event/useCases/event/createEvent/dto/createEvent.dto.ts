import { File } from '@nest-lab/fastify-multer';
import { ApiHideProperty } from '@nestjs/swagger';
import { IsOptional, ValidateIf, Validate } from 'class-validator';

import { ValidatedBoolean, ValidatedDateString, ValidatedString, ValidatedUUID } from '@/shared/decorators';

export class CreateEventDTO {
  @ValidatedString('nome')
  name: string;

  @ValidatedString('link de acesso')
  slug: string;

  @IsOptional()
  @ValidatedString('descrição')
  description?: string;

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
  @ValidatedUUID('usuário')
  userId?: string;

  @ApiHideProperty()
  isAdmin?: boolean;

  @ApiHideProperty()
  image?: File;
}
