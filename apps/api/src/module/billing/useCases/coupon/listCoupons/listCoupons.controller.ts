import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { ListCouponsService } from './listCoupons.service';

import { CouponDTO } from '@/module/billing/dto/coupon.dto';
import CouponMapper from '@/module/billing/mappers/coupon.mapper';
import { PaginationQuery } from '@/shared/core/infra/pagination.interface';
import { ValidatedQuery } from '@/shared/decorators';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserRoleGuard } from '@/shared/guards/userRole.guard';
import { ApiListResponse } from '@/shared/infra/docs/swagger/decorators/apiListResponse.decorator';
import { ListResponseDTO } from '@/shared/types/common';

@Controller('/coupon')
@ApiTags('coupon')
@UseGuards(JwtAuthGuard, UserRoleGuard)
export class ListCouponsController {
  constructor(private readonly useCase: ListCouponsService) {}

  @Get()
  @ApiListResponse(CouponDTO)
  async handle(@ValidatedQuery() query?: PaginationQuery): Promise<ListResponseDTO<CouponDTO>> {
    const result = await this.useCase.execute(query);

    return {
      data: result.data.map(({ coupon, usesCount }) => ({ ...CouponMapper.toDTO(coupon), usesCount })),
      meta: result.meta,
    };
  }
}
