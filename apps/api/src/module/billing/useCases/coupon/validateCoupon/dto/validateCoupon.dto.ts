import { ApiProperty } from '@nestjs/swagger';

import { ValidatedString } from '@/shared/decorators';

export class ValidateCouponDTO {
  @ValidatedString('cupom')
  code: string;
}

export class ValidateCouponResponseDTO {
  @ApiProperty()
  code: string;

  @ApiProperty({ description: 'Desconto em centavos' })
  discountAmount: number;

  @ApiProperty({ description: 'Preço do plano em centavos' })
  planPrice: number;

  @ApiProperty({ description: 'Valor a pagar em centavos, depois do cupom' })
  finalAmount: number;
}
