import { ApiProperty } from '@nestjs/swagger';

import { UserDTO } from './user.dto';

export class UserDetailsDTO extends UserDTO {
  @ApiProperty()
  eventsCount: number;
}
