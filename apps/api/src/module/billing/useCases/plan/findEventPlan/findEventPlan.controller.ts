import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { FindEventPlanService } from './findEventPlan.service';

import { PlanDTO } from '@/module/billing/dto/plan.dto';
import PlanMapper from '@/module/billing/mappers/plan.mapper';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';

@Controller('/plan')
@ApiTags('plan')
@UseGuards(JwtAuthGuard)
export class FindEventPlanController {
  constructor(private readonly useCase: FindEventPlanService) {}

  @Get('/event')
  async handle(): Promise<PlanDTO> {
    const result = await this.useCase.execute();

    return PlanMapper.toDTO(result);
  }
}
