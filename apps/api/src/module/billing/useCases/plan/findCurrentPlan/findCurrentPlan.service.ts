import { Inject, Injectable } from '@nestjs/common';

import FindCurrentPlanErrors from './findCurrentPlan.error';

import {
  IPlanRepository,
  IPlanRepositorySymbol,
} from '@/module/billing/repositories/plan.repository.interface';
import { PlanTypeEnum } from '@/shared/types/billing/plan';

@Injectable()
export class FindCurrentPlanService {
  constructor(@Inject(IPlanRepositorySymbol) private readonly planRepo: IPlanRepository) {}

  async execute() {
    const plan = await this.planRepo.findByType(PlanTypeEnum.EVENT_BASIC);

    if (!plan) {
      throw new FindCurrentPlanErrors.PlanNotFound();
    }

    return plan;
  }
}
