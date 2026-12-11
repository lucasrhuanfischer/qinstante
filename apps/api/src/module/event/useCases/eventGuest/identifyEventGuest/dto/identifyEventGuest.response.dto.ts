import { ApiProperty } from '@nestjs/swagger';

import { EventGuestDTO } from '@/module/event/dto/eventGuest.dto';

class IdentifyEventGuestToken {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  expiresIn: number;

  @ApiProperty()
  expiresAt: number;
}

class IdentifyEventGuestMeta {
  @ApiProperty()
  token: IdentifyEventGuestToken;

  @ApiProperty({ description: 'verdadeiro quando o telefone já participava do evento com o mesmo nome' })
  returning: boolean;
}

export class IdentifyEventGuestResponseDTO {
  @ApiProperty()
  data: EventGuestDTO;

  @ApiProperty()
  meta: IdentifyEventGuestMeta;
}
