import { ApiHideProperty } from '@nestjs/swagger';

import { ValidatedPhone } from '@/shared/decorators';

export class LookupEventGuestDTO {
  @ValidatedPhone({ message: 'Informe um telefone com DDD, como (11) 98888-7777.' })
  phone: string;

  @ApiHideProperty()
  eventId: string;
}
