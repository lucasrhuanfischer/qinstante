import { Controller, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { UpdateCouponDTO } from './dto/updateCoupon.dto';
import { UpdateCouponService } from './updateCoupon.service';

import { ValidatedBody, ValidatedParams } from '@/shared/decorators';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserRoleGuard } from '@/shared/guards/userRole.guard';
import { UpdateResponseDTO } from '@/shared/types/common';

@Controller('/coupon')
@ApiTags('coupon')
@UseGuards(JwtAuthGuard, UserRoleGuard)
export class UpdateCouponController {
  constructor(private readonly useCase: UpdateCouponService) {}

  @Put('/:id')
  async handle(
    @ValidatedBody() body: UpdateCouponDTO,
    @ValidatedParams('id') id: string,
  ): Promise<UpdateResponseDTO> {
    const result = await this.useCase.execute({ ...body, id });

    return { id: result };
  }
}
