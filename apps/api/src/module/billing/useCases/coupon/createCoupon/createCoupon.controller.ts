import { Controller, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { CreateCouponService } from './createCoupon.service';
import { CreateCouponDTO } from './dto/createCoupon.dto';

import { CouponDTO } from '@/module/billing/dto/coupon.dto';
import CouponMapper from '@/module/billing/mappers/coupon.mapper';
import { ValidatedBody } from '@/shared/decorators';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserRoleGuard } from '@/shared/guards/userRole.guard';

@Controller('/coupon')
@ApiTags('coupon')
@UseGuards(JwtAuthGuard, UserRoleGuard)
export class CreateCouponController {
  constructor(private readonly useCase: CreateCouponService) {}

  @Post()
  async handle(@ValidatedBody() body: CreateCouponDTO): Promise<CouponDTO> {
    const result = await this.useCase.execute(body);

    return CouponMapper.toDTO(result);
  }
}
