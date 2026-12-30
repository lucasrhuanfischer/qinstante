import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { FindEventPlanService } from './findEventPlan.service';

import { PlanDTO } from '@/module/billing/dto/plan.dto';
import PlanMapper from '@/module/billing/mappers/plan.mapper';

@Controller('/plan')
@ApiTags('plan')
export class FindEventPlanController {
  constructor(private readonly useCase: FindEventPlanService) {}

  @Get('/event')
  async handle(): Promise<PlanDTO> {
    const result = await this.useCase.execute();

    return PlanMapper.toDTO(result);
  }
}
