import { ApiHideProperty } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';

import Event from '@/module/event/domain/event/event';
import { ValidatedBoolean, ValidatedPhone, ValidatedString } from '@/shared/decorators';
import { EventSession } from '@/shared/types/user';

export class IdentifyEventGuestDTO {
  @IsOptional()
  @ValidatedString('nome')
  name?: string;

  @ValidatedPhone({ message: 'Informe um telefone com DDD, como (11) 98888-7777.' })
  phone: string;

  @IsOptional()
  @ValidatedBoolean('aceite', {
    message: 'Para participar, marque que você concorda com o uso do seu telefone.',
  })
  acceptedTerms?: boolean;

  @ApiHideProperty()
  eventId: string;

  @ApiHideProperty()
  event?: Event;

  @ApiHideProperty()
  session: EventSession;
}
