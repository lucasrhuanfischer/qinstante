import { ApiProperty } from '@nestjs/swagger';

import { ApiUUIDProperty } from '@/shared/infra/docs/swagger/decorators/apiUUIDProperty.decorator';

export class MemoryLikeDTO {
  @ApiUUIDProperty()
  id: string;

  @ApiProperty()
  likeCount: number;

  @ApiProperty()
  likedByMe: boolean;
}
