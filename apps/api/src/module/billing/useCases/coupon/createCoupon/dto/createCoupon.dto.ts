import { IsOptional } from 'class-validator';

import {
  ValidatedBoolean,
  ValidatedDateString,
  ValidatedInt,
  ValidatedMinValue,
  ValidatedString,
} from '@/shared/decorators';

export class CreateCouponDTO {
  @ValidatedString('código')
  code: string;

  @ValidatedInt('valor do desconto')
  @ValidatedMinValue('valor do desconto', 0)
  discountAmount: number;

  @IsOptional()
  @ValidatedDateString('data de validade')
  expiresAt?: string | null;

  @IsOptional()
  @ValidatedInt('limite de usos')
  @ValidatedMinValue('limite de usos', 0)
  maxUses?: number | null;

  @IsOptional()
  @ValidatedBoolean('permitir mais de um uso por organizador')
  allowMultipleUsesPerUser?: boolean;

  @IsOptional()
  @ValidatedBoolean('ativo')
  enabled?: boolean;
}
