import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { BaseEntityDTO } from '@/shared/core/dto/BaseEntityDTO';

export class CouponDTO extends BaseEntityDTO {
  @ApiProperty()
  code: string;

  @ApiProperty({ description: 'Desconto em centavos' })
  discountAmount: number;

  @ApiPropertyOptional()
  expiresAt?: Date | null;

  @ApiPropertyOptional()
  maxUses?: number | null;

  @ApiProperty()
  allowMultipleUsesPerUser: boolean;

  @ApiProperty()
  enabled: boolean;

  @ApiPropertyOptional()
  usesCount?: number;
}
