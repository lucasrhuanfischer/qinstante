import { ApiHideProperty, OmitType, PartialType } from '@nestjs/swagger';

import { CreateCouponDTO } from '../../createCoupon/dto/createCoupon.dto';

export class UpdateCouponDTO extends PartialType(OmitType(CreateCouponDTO, ['code'])) {
  @ApiHideProperty()
  id: string;
}
