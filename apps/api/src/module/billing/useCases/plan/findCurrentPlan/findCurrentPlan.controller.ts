import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { FindCurrentPlanService } from './findCurrentPlan.service';

import { PlanDTO } from '@/module/billing/dto/plan.dto';
import PlanMapper from '@/module/billing/mappers/plan.mapper';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';

@Controller('/plan')
@ApiTags('plan')
@UseGuards(JwtAuthGuard)
export class FindCurrentPlanController {
  constructor(private readonly useCase: FindCurrentPlanService) {}

  @Get('/current')
  async handle(): Promise<PlanDTO> {
    const result = await this.useCase.execute();

    return PlanMapper.toDTO(result);
  }
}
