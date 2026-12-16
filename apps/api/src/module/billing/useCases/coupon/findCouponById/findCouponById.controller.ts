import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { FindCouponByIdService } from './findCouponById.service';

import { CouponDTO } from '@/module/billing/dto/coupon.dto';
import CouponMapper from '@/module/billing/mappers/coupon.mapper';
import { ValidatedParams } from '@/shared/decorators';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserRoleGuard } from '@/shared/guards/userRole.guard';

@Controller('/coupon')
@ApiTags('coupon')
@UseGuards(JwtAuthGuard, UserRoleGuard)
export class FindCouponByIdController {
  constructor(private readonly useCase: FindCouponByIdService) {}

  @Get('/:id')
  async handle(@ValidatedParams('id') id: string): Promise<CouponDTO> {
    const { coupon, usesCount } = await this.useCase.execute(id);

    return { ...CouponMapper.toDTO(coupon), usesCount };
  }
}
