import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';

import { FileDTO } from '@/module/shared/dto/file.dto';
import { BaseEntityDTO } from '@/shared/core/dto/BaseEntityDTO';
import { ApiUUIDProperty } from '@/shared/infra/docs/swagger/decorators/apiUUIDProperty.decorator';

export class MemoryDTO extends BaseEntityDTO {
  @ApiUUIDProperty()
  eventId: string;

  @ApiUUIDProperty()
  fileId: string | null;

  @ApiUUIDProperty({ nullable: true })
  challengeId: string | null;

  @ApiProperty()
  identifier?: string;

  @ApiProperty()
  description?: string;

  @ApiProperty()
  message?: string;

  @ApiProperty()
  hidden?: boolean;

  @ApiProperty()
  likeCount: number;

  @ApiProperty({ description: 'Se o convidado da sessão curtiu a foto. Sempre false para o organizador.' })
  likedByMe: boolean;

  @ApiProperty({
    description: 'Se a foto foi enviada pelo convidado da sessão. Sempre false para o organizador.',
  })
  isMine: boolean;

  @ApiHideProperty()
  file?: FileDTO;
}
