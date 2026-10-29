import { ApiProperty } from '@nestjs/swagger';

export class SignUpPasswordlessStatusDTO {
  @ApiProperty()
  enabled: boolean;
}
