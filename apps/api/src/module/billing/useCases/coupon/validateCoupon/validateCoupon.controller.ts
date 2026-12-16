import { Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { ValidateCouponDTO, ValidateCouponResponseDTO } from './dto/validateCoupon.dto';
import { ValidateCouponService } from './validateCoupon.service';

import User from '@/module/user/domain/user/user';
import { ValidatedBody } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';

@Controller('/coupon')
@ApiTags('coupon')
@UseGuards(JwtAuthGuard)
export class ValidateCouponController {
  constructor(private readonly useCase: ValidateCouponService) {}

  @Post('/validate')
  @HttpCode(HttpStatus.OK)
  async handle(
    @GetUser() user: User,
    @ValidatedBody() body: ValidateCouponDTO,
  ): Promise<ValidateCouponResponseDTO> {
    return this.useCase.execute({ code: body.code, userId: user.id.toValue() });
  }
}
